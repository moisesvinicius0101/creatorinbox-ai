

import re

from app.schemas import Category, Classification, EmailIn
from app.services import llm

SPAM = re.compile(r"gift card|wire transfer|crypto|click here|lottery|password|act now", re.I)
OPPORTUNITY = re.compile(r"collaborat|partnership|sponsor|campaign|\$\s?\d", re.I)


def classify(email: EmailIn) -> Classification:
    """Classify with Adaption, or use local rules in demo mode."""
    if llm.enabled():
        return llm.complete_json(
            "Classify as SPAM only when there are clear scam or phishing signals, such as requests for passwords or gift cards. Use OPPORTUNITY for brand collaboration offers, including unsolicited or incomplete offers. Use OTHER for unrelated messages. Return category and confidence from 0 to 1.",
            email, Classification,
        )
    text = f"{email.subject or ''} {email.body}"
    if SPAM.search(text):
        return Classification(category=Category.SPAM, confidence=0.9)
    if OPPORTUNITY.search(text):
        return Classification(category=Category.OPPORTUNITY, confidence=0.85)
    return Classification(category=Category.OTHER, confidence=0.7)