

from app.schemas import EmailIn, ExtractedOffer

LABELS = {"offer_amount": "the budget", "currency": "the currency", "deadline": "the campaign deadline"}


def generate(email: EmailIn, offer: ExtractedOffer) -> str:
    """STUB template. TODO: LLM call conditioned on the validated offer."""
    if offer.is_valid:
        return ("Hi! Thank you for reaching out. We'd love to explore this collaboration. "
                "Could you share the campaign brief and usage rights so we can confirm rates and next steps?")
    asks = ", ".join(LABELS.get(f, f) for f in offer.missing_fields)
    return f"Hi! Thank you for reaching out. We're interested. Could you confirm {asks}?"