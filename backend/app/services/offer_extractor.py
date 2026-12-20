

import re
from datetime import date

from app.schemas import EmailIn, ExtractedOffer
from app.services import llm

ALLOWED_CURRENCIES = {"USD", "BRL", "EUR"}
MONTHS = ["january", "february", "march", "april", "may", "june", "july",
          "august", "september", "october", "november", "december"]


def _extract_raw(email: EmailIn) -> ExtractedOffer:
    """Extract stated facts only; validate() decides validity."""
    if llm.enabled():
        return llm.complete_json(
            "Extract only explicitly stated offer facts. Use null for unknown fields. Currency must be USD, BRL, EUR or null. Use ISO YYYY-MM-DD for deadline when unambiguous. Set is_valid false and missing_fields empty; Python validates the result.",
            email, ExtractedOffer,
        )
    text = f"{email.subject or ''} {email.body}"
    amount = re.search(r"\$\s?([\d,]+(?:\.\d+)?)", text)
    platform = re.search(r"instagram|tiktok|youtube", text, re.I)
    when = re.search(rf"({'|'.join(MONTHS)})\s+(\d{{1,2}})", text, re.I)
    deadline = None
    if when:
        month, day, today = MONTHS.index(when.group(1).lower()) + 1, int(when.group(2)), date.today()
        try:
            deadline = date(today.year, month, day)
            if deadline < today:
                deadline = date(today.year + 1, month, day)
        except ValueError:
            deadline = None
    return ExtractedOffer(
        offer_amount=float(amount.group(1).replace(",", "")) if amount else None,
        currency="USD" if amount else None,
        platform=platform.group(0).capitalize() if platform else None,
        deadline=deadline,
    )


def validate(offer: ExtractedOffer) -> ExtractedOffer:
    """Deterministic rules the LLM never decides."""
    missing = []
    if offer.offer_amount is None:
        missing.append("offer_amount")
    if offer.currency not in ALLOWED_CURRENCIES:
        missing.append("currency")
    if offer.deadline is None or offer.deadline < date.today():
        missing.append("deadline")
    return offer.model_copy(update={"missing_fields": missing, "is_valid": not missing})


def extract(email: EmailIn) -> ExtractedOffer:
    return validate(_extract_raw(email))