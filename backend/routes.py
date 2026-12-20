"""REST API routes. Consistent shape: {success, data} or {success:false, error:{message, fields?}}."""
import logging
import os
import re
from datetime import timedelta

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import func, or_

import ai_service
from config import ENV_PATH
from database import db
from models import CATEGORIES, STATUSES, URGENCIES, Inquiry, utcnow

logger = logging.getLogger("smart_support.routes")
api = Blueprint("api", __name__, url_prefix="/api")

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$")
PHONE_RE = re.compile(r"^\+?[0-9]{10,15}$")


def ok(data, status=200, **extra):
    return jsonify({"success": True, "data": data, **extra}), status


def fail(message, status=400, fields=None):
    body = {"success": False, "error": {"message": message}}
    if fields:
        body["error"]["fields"] = fields
    return jsonify(body), status


def validate_inquiry(payload):
    """Returns (clean_dict, errors_dict)."""
    errors = {}
    name = str(payload.get("customer_name") or payload.get("name") or "").strip()
    email = str(payload.get("email") or "").strip()
    phone = re.sub(r"[\s\-()]", "", str(payload.get("phone") or ""))
    legacy = str(payload.get("contact") or "").strip()
    message = str(payload.get("message") or "").strip()

    if legacy and not (email or phone):  # single "contact" field support
        if "@" in legacy:
            email = legacy
        else:
            phone = re.sub(r"[\s\-()]", "", legacy)

    if len(name) < 2:
        errors["customer_name"] = "Please enter your name (at least 2 characters)."
    elif len(name) > 100:
        errors["customer_name"] = "Name is too long (max 100 characters)."
    if not email and not phone:
        errors["contact"] = "Provide an email address or a mobile number."
    if email and not EMAIL_RE.match(email):
        errors["email"] = "Enter a valid email address."
    if phone and not PHONE_RE.match(phone):
        errors["phone"] = "Enter a valid mobile number (10-15 digits, optional +country code)."
    if len(message) < 10:
        errors["message"] = "Please describe your inquiry (at least 10 characters)."
    elif len(message) > 3000:
        errors["message"] = "Message is too long (max 3000 characters)."

    contact = " | ".join(x for x in (email, phone) if x)
    return {"customer_name": name, "contact": contact, "message": message}, errors


def _ai_config():
    c = current_app.config
    return {k: c.get(k) for k in ("GEMINI_API_KEY", "GEMINI_MODEL", "GEMINI_TIMEOUT_SECONDS")}


def _commit_or_fail(action):
    try:
        db.session.commit()
        return None
    except Exception:  # noqa: BLE001
        db.session.rollback()
        logger.exception("Database error while %s", action)
        return fail("A database error occurred. Please try again.", 500)


@api.get("/health")
def health():
    try:
        db.session.execute(db.text("SELECT 1"))
        db_ok = True
    except Exception:  # noqa: BLE001
        db_ok = False
    return ok({
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "unavailable",
        "ai_configured": bool(current_app.config.get("GEMINI_API_KEY")),
        "env_file_found": os.path.exists(ENV_PATH),
        "model": current_app.config.get("GEMINI_MODEL"),
        "time": utcnow().isoformat() + "Z",
    }, 200 if db_ok else 503)


@api.post("/inquiries")
def create_inquiry():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return fail("Request body must be valid JSON.", 400)
    clean, errors = validate_inquiry(payload)
    if errors:
        return fail("Please correct the highlighted fields.", 422, errors)

    # Server-side duplicate guard: identical submission within 30s returns the existing record.
    dup = Inquiry.query.filter(
        Inquiry.contact == clean["contact"], Inquiry.message == clean["message"],
        Inquiry.created_at >= utcnow() - timedelta(seconds=30)).first()
    if dup:
        return ok(dup.to_dict(), 200, duplicate=True)

    result = ai_service.triage_message(clean["customer_name"], clean["contact"], clean["message"], _ai_config())
    inquiry = Inquiry(**clean, **result, status="New")
    db.session.add(inquiry)
    err = _commit_or_fail("saving inquiry")
    if err:
        return err
    return ok(inquiry.to_dict(), 201)


@api.get("/inquiries")
def list_inquiries():
    q = Inquiry.query
    args = request.args
    if args.get("status") in STATUSES:
        q = q.filter(Inquiry.status == args["status"])
    if args.get("category") in CATEGORIES:
        q = q.filter(Inquiry.category == args["category"])
    if args.get("urgency") in URGENCIES:
        q = q.filter(Inquiry.urgency == args["urgency"])
    search = (args.get("q") or args.get("search") or "").strip()[:100]
    if search:
        like = f"%{search}%"
        q = q.filter(or_(Inquiry.customer_name.ilike(like), Inquiry.message.ilike(like),
                         Inquiry.contact.ilike(like), Inquiry.summary.ilike(like)))
    q = q.order_by(Inquiry.created_at.asc() if args.get("sort") == "oldest" else Inquiry.created_at.desc(), Inquiry.id.desc())

    try:
        page = max(int(args.get("page", 1)), 1)
        per_page = min(max(int(args.get("per_page", 10)), 1), 100)
    except ValueError:
        return fail("page and per_page must be integers.", 400)
    total = q.count()
    items = q.offset((page - 1) * per_page).limit(per_page).all()
    return ok([i.to_dict() for i in items],
              pagination={"page": page, "per_page": per_page, "total": total, "pages": max((total + per_page - 1) // per_page, 1)})


@api.get("/inquiries/<int:inquiry_id>")
def get_inquiry(inquiry_id):
    inquiry = db.session.get(Inquiry, inquiry_id)
    return ok(inquiry.to_dict()) if inquiry else fail("Inquiry not found.", 404)


@api.patch("/inquiries/<int:inquiry_id>/status")
def update_status(inquiry_id):
    inquiry = db.session.get(Inquiry, inquiry_id)
    if not inquiry:
        return fail("Inquiry not found.", 404)
    payload = request.get_json(silent=True) or {}
    status = payload.get("status")
    if status not in STATUSES:
        return fail(f"Status must be one of: {', '.join(STATUSES)}.", 422, {"status": "Invalid status"})
    inquiry.status = status
    err = _commit_or_fail("updating status")
    return err or ok(inquiry.to_dict())


@api.post("/inquiries/<int:inquiry_id>/retry-ai")
def retry_ai(inquiry_id):
    """Re-run AI triage for an inquiry (useful after an outage produced a fallback)."""
    inquiry = db.session.get(Inquiry, inquiry_id)
    if not inquiry:
        return fail("Inquiry not found.", 404)
    result = ai_service.triage_message(inquiry.customer_name, inquiry.contact, inquiry.message, _ai_config())
    if result["ai_processing_status"] == "fallback":
        return fail("AI is still unavailable. The inquiry keeps its current triage.", 503)
    for k, v in result.items():
        setattr(inquiry, k, v)
    err = _commit_or_fail("retrying AI")
    return err or ok(inquiry.to_dict())


@api.post("/inquiries/retry-all")
def retry_all():
    """Re-run AI triage for every inquiry that fell back (max 25 per call). Stops early if AI is down."""
    pending = Inquiry.query.filter(Inquiry.ai_processing_status == "fallback").order_by(Inquiry.id.desc()).limit(25).all()
    fixed, last_error = 0, None
    for inquiry in pending:
        result = ai_service.triage_message(inquiry.customer_name, inquiry.contact, inquiry.message, _ai_config())
        if result["ai_processing_status"] == "fallback":
            last_error = result["ai_error"]
            break
        for k, v in result.items():
            setattr(inquiry, k, v)
        fixed += 1
    err = _commit_or_fail("bulk AI retry")
    return err or ok({"fixed": fixed, "attempted": len(pending), "last_error": last_error})


@api.delete("/inquiries/<int:inquiry_id>")
def delete_inquiry(inquiry_id):
    inquiry = db.session.get(Inquiry, inquiry_id)
    if not inquiry:
        return fail("Inquiry not found.", 404)
    db.session.delete(inquiry)
    err = _commit_or_fail("deleting inquiry")
    return err or ok({"id": inquiry_id, "deleted": True})


@api.get("/dashboard/stats")
def dashboard_stats():
    count = lambda *f: db.session.query(func.count(Inquiry.id)).filter(*f).scalar() or 0
    total = count()
    by_cat = dict(db.session.query(Inquiry.category, func.count(Inquiry.id)).group_by(Inquiry.category).all())
    by_urg = dict(db.session.query(Inquiry.urgency, func.count(Inquiry.id)).group_by(Inquiry.urgency).all())

    days = 14
    today = utcnow().date()
    start = today - timedelta(days=days - 1)
    rows = Inquiry.query.filter(Inquiry.created_at >= start).all()
    trend = {(start + timedelta(days=i)).isoformat(): {"new": 0, "resolved": 0} for i in range(days)}
    for r in rows:
        d = r.created_at.date().isoformat()
        if d in trend:
            trend[d]["new"] += 1
            if r.status == "Resolved":
                trend[d]["resolved"] += 1
    recent = Inquiry.query.order_by(Inquiry.created_at.desc(), Inquiry.id.desc()).limit(6).all()

    return ok({
        "total": total,
        "new": count(Inquiry.status == "New"),
        "reviewed": count(Inquiry.status == "Reviewed"),
        "resolved": count(Inquiry.status == "Resolved"),
        "high_urgency": count(Inquiry.urgency == "High", Inquiry.status != "Resolved"),
        "manual_review": count(Inquiry.category == "Needs Manual Review", Inquiry.status != "Resolved"),
        "by_category": {c: by_cat.get(c, 0) for c in CATEGORIES},
        "by_urgency": {u: by_urg.get(u, 0) for u in URGENCIES},
        "trend": [{"date": d, **v} for d, v in trend.items()],
        "recent": [r.to_dict() for r in recent],
    })
