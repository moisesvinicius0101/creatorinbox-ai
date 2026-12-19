# Adaption setup

The FastAPI backend reads `backend/.env` locally and environment variables in
hosted environments. Copy `backend/.env.example` to `backend/.env` and set
`ADAPTION_API_KEY` to your private key. Never commit this file or put the key
in frontend variables. Optionally set `ADAPTION_MODEL` to a hosted model ID
available to your account. The default is `qwen3.5-397b`.

Run from the repository root after installing `backend/requirements.txt`.

```bash
cd backend
python -m uvicorn app.main:app --reload
```

Without a key, classification and extraction use local demo rules. With a key,
the backend calls Adaption and validates the returned JSON. Provider failures
return a generic processing error. A 401 means the key or account authorization
needs checking. Test with synthetic emails first and check credit eligibility
and model access in your Adaption account.

Email content is sent to Adaption when enabled. Review provider data terms
before processing real inboxes. The current API is intended for a local demo
and needs authentication, rate limits and restricted CORS before public use.
