

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.google_mail import router as google_mail_router
from app.pipeline import process_email
from app.services import llm
from app.schemas import EmailIn, EmailResult

app = FastAPI(title="CreatorInbox AI")
app.include_router(google_mail_router)

class RedactQueryStrings(logging.Filter):
    def filter(self, record):
        # Uvicorn access records include the request target as argument 3.
        if isinstance(record.args, tuple) and len(record.args) == 5 and isinstance(record.args[2], str):
            args = list(record.args)
            args[2] = args[2].split("?", 1)[0]
            record.args = tuple(args)
        return True


logging.getLogger("uvicorn.access").addFilter(RedactQueryStrings())
# Local development only. Public deployment requires authentication and HTTPS.
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
                   allow_credentials=True, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/capabilities")
def capabilities():
    return {"processing_mode": llm.mode()}


@app.post("/process", response_model=EmailResult)
def process(email: EmailIn):
    return process_email(email)


@app.post("/review/process")
def process_with_review(email: EmailIn):
    result = process_email(email)
    return {"result": result, "review_reason": getattr(result.classification, "reason", "")}


@app.post("/process/batch", response_model=list[EmailResult])
def process_batch(emails: list[EmailIn]):
    return [process_email(e) for e in emails]