"""ORM models."""
from datetime import datetime, timezone
from database import db

CATEGORIES = ["Sales", "Support", "Appointment", "Billing", "Spam", "Needs Manual Review"]
URGENCIES = ["Low", "Medium", "High"]
STATUSES = ["New", "Reviewed", "Resolved"]


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Inquiry(db.Model):
    __tablename__ = "inquiries"

    id = db.Column(db.Integer, primary_key=True)
    customer_name = db.Column(db.String(100), nullable=False)
    contact = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(40), nullable=False, index=True)
    urgency = db.Column(db.String(10), nullable=False, index=True)
    summary = db.Column(db.Text, nullable=False)
    suggested_reply = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(15), nullable=False, default="New", index=True)
    # "success" = AI answered and passed validation, "fallback" = AI failed, safe defaults saved
    ai_processing_status = db.Column(db.String(15), nullable=False, default="success")
    ai_error = db.Column(db.String(60))  # short safe error code only (never raw provider errors)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    def to_dict(self):
        iso = lambda d: d.isoformat() + "Z" if d else None
        return {
            "id": self.id,
            "customer_name": self.customer_name,
            "contact": self.contact,
            "message": self.message,
            "category": self.category,
            "urgency": self.urgency,
            "summary": self.summary,
            "suggested_reply": self.suggested_reply,
            "status": self.status,
            "ai_processing_status": self.ai_processing_status,
            "ai_error": self.ai_error,
            "needs_manual_review": self.category == "Needs Manual Review" or self.ai_processing_status == "fallback",
            "created_at": iso(self.created_at),
            "updated_at": iso(self.updated_at),
        }
