# Local Gmail read-only test

Register a Google Web application OAuth client with this exact redirect URI.

```text
http://localhost:8000/auth/google/callback
```

Enable Gmail API and add your account to the OAuth app's test users. Set
GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI in the ignored
backend/.env. Never commit or share credentials.

From the repository root start the backend and frontend in separate terminals.

```bash
cd backend
.venv/bin/python -m uvicorn app.main:app --reload
```

```bash
cd frontend
npm run dev
```

Open http://localhost:5173 (use localhost consistently). Go to Settings, choose
Connect Gmail, and complete Google's consent screen. Then select Preview latest
5 messages. The preview displays sender and subject. No mail is sent to Adaption.

This test keeps access tokens in backend memory until expiry or restart. It
does not request refresh tokens, modify mail, or revoke Google's grant on local
disconnect. Remove the app's access in your Google Account to revoke the grant.
This flow is for local testing only. Public deployment requires user
authentication, secure persistent token storage, HTTPS and Google verification
where applicable.

## Sync and AI review

1. Connect Gmail, then open Inbox.
2. Read the disclosure and opt in to sending synced sender, subject and text to Adaption.
3. Select Sync inbox. Each run checks the latest 10 inbox messages and analyzes
   up to 3 uncached messages. Successful results are deduplicated in memory.
4. Optionally enable auto-sync. It checks about every 60 seconds while the
   dashboard remains open. Browser throttling and slow model responses can
   delay checks. Stop after current message cancels the remaining batch.

Only inline text is used, capped at 6,000 characters. Attachments are skipped.
Messages and results remain in local application memory; no mail is sent,
deleted or permanently stored by this feature. Disconnect clears the session
cache. Tokens expire and restarting the backend requires reconnecting. Auto-sync
is paused when consent is withdrawn. A request already in flight may finish.

The user must agree to the disclosed third-party processing. Before using real
mail, verify Adaption's data handling and Google Workspace Limited Use terms,
including restrictions on training generalized models. Public deployment
requires additional security and verification. See
https://developers.google.com/workspace/workspace-api-user-data-developer-policy
