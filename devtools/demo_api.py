"""Local-only mock of the provisional processing contract. No LLM or email access."""
from datetime import datetime, timezone

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="CreatorInbox local mock", docs_url=None, redoc_url=None)


class EmailIn(BaseModel):
    msg_id: str = Field(min_length=1, max_length=100)
    sender: str = Field(max_length=300)
    subject: str = Field(min_length=1, max_length=500)
    body: str = Field(min_length=1, max_length=20000)


@app.get("/health")
def health():
    return {"status": "ok", "mode": "mock"}


@app.post("/process")
def process(email: EmailIn):
    text = (email.subject + " " + email.body).lower()
    category = "SPAM" if any(word in text for word in ("verify password", "urgent verification")) else (
        "OPPORTUNITY" if any(word in text for word in ("collaboration", "partnership", "campaign", "offer")) else "OTHER"
    )
    return {
        "msg_id": email.msg_id, "status": "processed",
        "classification": {"category": category, "confidence": 0.9},
        "extracted_offer": None,
        "agent_response": {
            "action": "reply_drafted" if category == "OPPORTUNITY" else "ignored",
            "suggested_reply": "Thank you for reaching out. Could you share the campaign brief, budget and timeline?" if category == "OPPORTUNITY" else ""
        }
    }


@app.post("/process/batch")
def batch(emails: list[EmailIn]):
    return [process(email) for email in emails]
