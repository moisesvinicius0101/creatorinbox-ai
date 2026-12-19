
from app.schemas import AgentResponse, Category, EmailIn, EmailResult
from app.services import classifier, email_processor, offer_extractor, output_manager, reply_generator

CONFIDENCE_MIN = 0.6


def process_email(email: EmailIn) -> EmailResult:
    """Runs one email through the pipeline. Never raises: errors become an error result."""
    try:
        clean = email_processor.prepare(email)
        cls = classifier.classify(clean)

        if cls.confidence < CONFIDENCE_MIN:
            return output_manager.build(email, cls, None, AgentResponse(action="needs_review"))
        if cls.category != Category.OPPORTUNITY:
            return output_manager.build(email, cls, None, AgentResponse(action="ignored"))

        offer = offer_extractor.extract(clean)
        reply = reply_generator.generate(clean, offer)
        return output_manager.build(email, cls, offer, AgentResponse(action="reply_drafted", suggested_reply=reply))
    except Exception as exc:  # one bad email must not break the batch
        return EmailResult(msg_id=email.msg_id, status="error", error=str(exc))