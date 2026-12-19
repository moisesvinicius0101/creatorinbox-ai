

import re

from app.schemas import Category, Classification, EmailIn

SPAM = re.compile(r"gift card|wire transfer|crypto|click here|lottery|password|act now", re.I)
OPPORTUNITY = re.compile(r"collaborat|partnership|sponsor|campaign|\$\s?\d", re.I)


def classify(email: EmailIn) -> Classification:
    """STUB with keyword rules so the pipeline runs.
    TODO: replace the body with an LLM call via llm.complete_json(..., Classification)."""
    text = f"{email.subject or ''} {email.body}"
    if SPAM.search(text):
        return Classification(category=Category.SPAM, confidence=0.9)
    if OPPORTUNITY.search(text):
        return Classification(category=Category.OPPORTUNITY, confidence=0.85)
    return Classification(category=Category.OTHER, confidence=0.7)