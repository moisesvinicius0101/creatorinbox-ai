
"""SHARED CONTRACT between the backend and the AI layer.
PROVISIONAL: adjust to the official Starter Kit, and only after agreeing with the team."""
from datetime import date
from enum import Enum

from pydantic import BaseModel, Field


class Category(str, Enum):
    SPAM = "SPAM"
    OPPORTUNITY = "OPPORTUNITY"
    OTHER = "OTHER"


class EmailIn(BaseModel):
    msg_id: str
    sender: str | None = None
    subject: str | None = None
    body: str


class Classification(BaseModel):
    category: Category
    confidence: float = Field(ge=0, le=1)


class ExtractedOffer(BaseModel):
    is_valid: bool = False
    offer_amount: float | None = Field(default=None, gt=0)
    currency: str | None = None
    platform: str | None = None
    deliverables: str | None = None
    deadline: date | None = None
    missing_fields: list[str] = Field(default_factory=list)


class AgentResponse(BaseModel):
    action: str  # "reply_drafted" | "ignored" | "needs_review"
    suggested_reply: str | None = None


class EmailResult(BaseModel):
    msg_id: str
    status: str  # "processed" | "error"
    classification: Classification | None = None
    extracted_offer: ExtractedOffer | None = None
    agent_response: AgentResponse | None = None
    error: str | None = None