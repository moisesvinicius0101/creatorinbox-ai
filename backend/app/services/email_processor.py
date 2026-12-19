
import html
import re

from app.schemas import EmailIn

MAX_CHARS = 6000  # keeps LLM prompts small and cheap


def prepare(email: EmailIn) -> EmailIn:
    """Plain Python: strip HTML tags, decode entities, collapse whitespace, truncate."""
    text = re.sub(r"<[^>]+>", " ", email.body)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip()[:MAX_CHARS]
    return email.model_copy(update={"body": text})