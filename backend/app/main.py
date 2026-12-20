

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.pipeline import process_email
from app.services import llm
from app.schemas import EmailIn, EmailResult

app = FastAPI(title="CreatorInbox AI")

# DEV ONLY: lets a frontend served from another port call the API. Restrict before any real deployment.
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/capabilities")
def capabilities():
    return {"processing_mode": llm.mode()}


@app.post("/process", response_model=EmailResult)
def process(email: EmailIn):
    return process_email(email)


@app.post("/process/batch", response_model=list[EmailResult])
def process_batch(emails: list[EmailIn]):
    return [process_email(e) for e in emails]