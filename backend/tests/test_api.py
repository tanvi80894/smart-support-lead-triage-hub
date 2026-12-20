"""Run: pytest -v   (no API key needed - the Gemini call is simulated)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import pytest
import ai_service
from ai_service import AIError, validate_ai_response, triage_message
from app import create_app
from database import db
from models import Inquiry

GOOD = '{"category":"Sales","urgency":"Medium","summary":"Asks about pricing.","suggested_reply":"Happy to help."}'


@pytest.fixture()
def client(tmp_path, monkeypatch):
    app = create_app({"SQLALCHEMY_DATABASE_URI": f"sqlite:///{tmp_path/'t.db'}", "SEED_DEMO_DATA": False, "TESTING": True, "GEMINI_API_KEY": "x"})
    monkeypatch.setattr(ai_service, "call_gemini", lambda *a, **k: GOOD)
    c = app.test_client()
    c.app_ctx = app
    return c

VALID = {"customer_name": "Asha Rao", "email": "asha@example.com", "message": "What is the price of your pro plan please?"}

def post(c, **over): return c.post("/api/inquiries", json={**VALID, **over})

def test_valid_inquiry_saved(client):
    r = post(client); d = r.get_json()["data"]
    assert r.status_code == 201 and d["category"] == "Sales" and d["status"] == "New" and d["ai_processing_status"] == "success"

def test_invalid_email(client):
    r = post(client, email="not-an-email"); assert r.status_code == 422 and "email" in r.get_json()["error"]["fields"]

def test_invalid_phone(client):
    r = post(client, email="", phone="12ab"); assert r.status_code == 422 and "phone" in r.get_json()["error"]["fields"]

def test_phone_only_ok(client):
    assert post(client, email="", phone="+91 98765 43210").status_code == 201

def test_empty_message(client):
    assert post(client, message="   ").status_code == 422

def test_missing_contact(client):
    assert post(client, email="").status_code == 422

def test_non_json_body(client):
    assert client.post("/api/inquiries", data="x").status_code == 400

@pytest.mark.parametrize("exc,code", [
    (type("E", (Exception,), {"code": 429})("429 RESOURCE_EXHAUSTED quota"), "RATE_LIMIT"),
    (TimeoutError("request timed out"), "TIMEOUT"),
    (type("E", (Exception,), {"code": 403})("API key not valid"), "INVALID_API_KEY"),
    (type("E", (Exception,), {"code": 503})("unavailable"), "SERVICE_UNAVAILABLE"),
    (ConnectionError("connection refused"), "NETWORK_ERROR"),
])
def test_provider_failures_use_fallback(client, monkeypatch, exc, code):
    def boom(*a, **k): raise ai_service.AIError(ai_service._classify_exception(exc))
    monkeypatch.setattr(ai_service, "call_gemini", boom)
    res = triage_message("A", "a@b.co", "hello world there", {}, caller=boom)
    assert res["category"] == "Needs Manual Review" and res["urgency"] == "Medium" and res["ai_error"] == code

def test_api_saves_fallback_on_failure_not_500(client, monkeypatch):
    def boom(*a, **k): raise AIError("RATE_LIMIT")
    monkeypatch.setattr(ai_service, "call_gemini", boom)
    r = post(client); d = r.get_json()["data"]
    assert r.status_code == 201 and d["category"] == "Needs Manual Review" and d["ai_error"] == "RATE_LIMIT" and d["needs_manual_review"]
    with client.app_ctx.app_context():
        assert db.session.get(Inquiry, d["id"]).ai_processing_status == "fallback"

@pytest.mark.parametrize("bad", ["not json", "[1,2]", '{"category":"Sales"}', '{"category":"Pizza","urgency":"Low","summary":"a","suggested_reply":"b"}',
    '{"category":"Sales","urgency":"Urgent","summary":"a","suggested_reply":"b"}', '{"category":"Sales","urgency":"Low","summary":"","suggested_reply":"b"}', ""])
def test_malformed_ai_output_rejected(bad):
    with pytest.raises(AIError): validate_ai_response(bad)

def test_fenced_and_case_insensitive_json_accepted():
    r = validate_ai_response('```json\n{"category":"billing","urgency":"HIGH","summary":"s","suggested_reply":"r"}\n```')
    assert (r["category"], r["urgency"]) == ("Billing", "High")

def test_malformed_json_through_api(client, monkeypatch):
    monkeypatch.setattr(ai_service, "call_gemini", lambda *a, **k: "{oops")
    d = post(client).get_json()["data"]; assert d["ai_error"] == "MALFORMED_JSON" and d["category"] == "Needs Manual Review"

def test_list_filter_get_update_stats_delete(client):
    ids = [post(client, message=f"Question number {i} about pricing").get_json()["data"]["id"] for i in range(3)]
    assert len(client.get("/api/inquiries").get_json()["data"]) == 3
    assert client.get("/api/inquiries?category=Spam").get_json()["pagination"]["total"] == 0
    assert client.get("/api/inquiries?q=number 1").get_json()["pagination"]["total"] == 1
    assert client.get(f"/api/inquiries/{ids[0]}").status_code == 200
    assert client.get("/api/inquiries/999").status_code == 404
    for s in ("Reviewed", "Resolved"):
        r = client.patch(f"/api/inquiries/{ids[0]}/status", json={"status": s}); assert r.get_json()["data"]["status"] == s
    assert client.patch(f"/api/inquiries/{ids[0]}/status", json={"status": "Bogus"}).status_code == 422
    st = client.get("/api/dashboard/stats").get_json()["data"]
    assert st["total"] == 3 and st["resolved"] == 1 and st["new"] == 2 and len(st["trend"]) == 14
    assert client.delete(f"/api/inquiries/{ids[1]}").status_code == 200
    assert client.get("/api/dashboard/stats").get_json()["data"]["total"] == 2

def test_duplicate_submission_guard(client):
    a = post(client); b = post(client)
    assert a.status_code == 201 and b.status_code == 200 and b.get_json()["duplicate"]
    assert client.get("/api/inquiries").get_json()["pagination"]["total"] == 1

def test_health(client):
    d = client.get("/api/health").get_json()["data"]; assert d["status"] == "healthy"

def test_seed(tmp_path):
    app = create_app({"SQLALCHEMY_DATABASE_URI": f"sqlite:///{tmp_path/'s.db'}", "SEED_DEMO_DATA": True})
    with app.app_context(): assert Inquiry.query.count() == 60

def test_retry_all_recovers_fallbacks(client, monkeypatch):
    def boom(*a, **k): raise AIError("NO_API_KEY")
    monkeypatch.setattr(ai_service, "call_gemini", boom)
    ids = [post(client, message=f"Please tell me about plan number {i}").get_json()["data"]["id"] for i in range(2)]
    assert client.post("/api/inquiries/retry-all").get_json()["data"]["fixed"] == 0   # AI still down -> nothing changes, no crash
    monkeypatch.setattr(ai_service, "call_gemini", lambda *a, **k: GOOD)
    r = client.post("/api/inquiries/retry-all").get_json()["data"]
    assert r["fixed"] == 2
    assert client.get(f"/api/inquiries/{ids[0]}").get_json()["data"]["category"] == "Sales"
