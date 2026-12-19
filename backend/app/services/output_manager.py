

from app.schemas import AgentResponse, Classification, EmailIn, EmailResult, ExtractedOffer


def build(email: EmailIn, classification: Classification,
          offer: ExtractedOffer | None, response: AgentResponse) -> EmailResult:
    """Deterministic assembly of the final result. Adapt to the official format here."""
    return EmailResult(msg_id=email.msg_id, status="processed", classification=classification,
                       extracted_offer=offer, agent_response=response)