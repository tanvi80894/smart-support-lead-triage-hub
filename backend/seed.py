"""Demo dataset: ~60 realistic inquiries spread over the last 30 days so the dashboard and history look alive.
All contacts use example.com / fictional numbers. Run:  flask --app app seed [--reset]
"""
import random
from datetime import timedelta

from database import db
from models import Inquiry, utcnow

FIRST = ["Priya", "Rohan", "Anita", "Karan", "Meera", "Aarav", "Sneha", "Vikram", "Neha", "Rahul", "Pooja", "Amit",
         "Divya", "Siddharth", "Kavya", "Arjun", "Isha", "Manish", "Ritu", "Tanvi", "Omkar", "Shruti", "Yash", "Nikita"]
LAST = ["Sharma", "Mehta", "Desai", "Singh", "Nair", "Patil", "Kulkarni", "Iyer", "Gupta", "Joshi", "Shah", "Reddy", "Deshmukh", "Verma"]

# (category, urgency, message, summary, reply)
TEMPLATES = [
    ("Sales", "Medium", "Hi, we are a 40-member team and would like pricing for your enterprise plan. Can someone arrange a demo this week?",
     "Customer wants enterprise pricing and a demo.", "Thank you for your interest! We would be happy to share our enterprise options and schedule a demo. Could you tell us your preferred time?"),
    ("Sales", "Low", "Do you offer any discounts for non-profit organisations? We are considering your service for next quarter.",
     "Non-profit asking about discounts for next quarter.", "Thanks for reaching out. Our team will confirm whether any non-profit offers are available and get back to you."),
    ("Sales", "High", "We need 200 licences before Friday for a client launch. Please send a quote immediately, we are ready to pay today.",
     "Ready-to-buy customer needs a 200-licence quote before Friday.", "Thank you for contacting us. We have flagged this as a priority and our sales team will send a quote as soon as possible."),
    ("Support", "High", "URGENT: our checkout has been down for 2 hours and we are losing orders. Please fix this right now!",
     "Checkout outage causing lost orders for two hours.", "We are sorry for the trouble. Your issue has been escalated to our technical team and we will update you shortly."),
    ("Support", "Medium", "I cannot log in to my account after resetting my password. The reset email arrives but the link says expired.",
     "Customer cannot log in because the password reset link shows as expired.", "Sorry about that. Please request a new reset link while we look into the issue on our side."),
    ("Support", "Low", "The export to CSV button works but the column order seems different from last month. Is that intended?",
     "Customer noticed a changed column order in CSV export.", "Thanks for flagging this. We will check whether the export format changed and confirm with you."),
    ("Support", "High", "Our API is returning 500 errors for every request since this morning, our app is completely broken.",
     "API returning 500 errors and breaking the customer's app.", "We apologise for the disruption. Our engineers have been notified and are investigating. We will keep you updated."),
    ("Appointment", "Low", "Could I book an appointment for Thursday afternoon to discuss my account setup?",
     "Customer wants to book an appointment on Thursday afternoon.", "Thank you for reaching out. We will check our schedule and confirm a suitable time with you shortly."),
    ("Appointment", "Medium", "I need to reschedule my consultation from Monday to later in the week. Please let me know what works.",
     "Customer wants to reschedule a Monday consultation.", "Thanks for letting us know. Our team will share the available options for rescheduling."),
    ("Appointment", "Medium", "Is it possible to arrange an on-site visit for installation? Our office is in Pune.",
     "Customer requests an on-site installation visit in Pune.", "Thank you for your request. We will check on-site visit options for your location and get back to you."),
    ("Billing", "High", "I was charged twice for my November subscription. Please refund the duplicate payment as soon as possible.",
     "Customer was charged twice for the November subscription.", "We are sorry for the inconvenience. Our billing team will review the duplicate charge and update you soon."),
    ("Billing", "Medium", "Can you send me a GST invoice for last month's payment? The one I received is missing our GSTIN.",
     "Customer needs a corrected GST invoice for last month.", "Thank you for your message. Our billing team will review your invoice request and get back to you."),
    ("Billing", "Low", "What payment methods do you accept? I would like to switch from card to bank transfer.",
     "Customer asks about switching to bank transfer payments.", "Thanks for asking. We will confirm the available payment methods and help you with the change."),
    ("Spam", "Low", "CONGRATULATIONS!!! You have won $1,000,000. Click http://free-money.example/claim now to receive your prize!!!",
     "Prize-scam message with a suspicious link.", "Thank you for your message. This inquiry has been marked for review."),
    ("Spam", "Low", "Boost your SEO ranking 1000% in 24 hours. Cheap backlinks, guaranteed #1 on Google. Reply now.",
     "Unsolicited SEO marketing offer.", "Thank you for your message. This inquiry has been marked for review."),
    ("Needs Manual Review", "Medium", "hello? is this still the same thing as before or did something change on your side",
     "Inquiry requires manual review.", "Thank you for contacting us. Our team will review your inquiry and get back to you shortly."),
]


def seed_demo(reset=False, count=60, seed=42):
    if reset:
        Inquiry.query.delete()
        db.session.commit()
    if Inquiry.query.count() > 0:
        return 0
    rng = random.Random(seed)
    now = utcnow()
    weights = [4, 2, 1, 3, 4, 2, 1, 3, 2, 1, 3, 2, 1, 1, 1, 1]
    rows = []
    for i in range(count):
        cat, urg, msg, summ, reply = rng.choices(TEMPLATES, weights=weights)[0]
        name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
        slug = name.lower().replace(" ", ".")
        contact = f"{slug}@example.com" if rng.random() < 0.65 else f"+91{rng.randint(7000000000, 9899999999)}"
        age_days = min(int(rng.expovariate(1 / 9)), 29)
        created = now - timedelta(days=age_days, hours=rng.randint(0, 22), minutes=rng.randint(0, 59))
        if age_days > 10:
            status = rng.choices(["Resolved", "Reviewed", "New"], [7, 2, 1])[0]
        elif age_days > 3:
            status = rng.choices(["Resolved", "Reviewed", "New"], [4, 4, 2])[0]
        else:
            status = rng.choices(["Resolved", "Reviewed", "New"], [1, 3, 6])[0]
        fb = cat == "Needs Manual Review"
        rows.append(Inquiry(customer_name=name, contact=contact, message=msg, category=cat, urgency=urg, summary=summ,
                            suggested_reply=reply, status=status, created_at=created, updated_at=created,
                            ai_processing_status="fallback" if fb else "success", ai_error="TIMEOUT" if fb else None))
    db.session.add_all(rows)
    db.session.commit()
    return len(rows)
