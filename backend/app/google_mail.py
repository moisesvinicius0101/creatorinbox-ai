"""Local-only, read-only Gmail OAuth preview. Sessions live in memory."""
import base64
import hashlib
from html.parser import HTMLParser
import json
import os
import secrets
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request

from fastapi import APIRouter, HTTPException, Request as WebRequest
from pydantic import BaseModel
from fastapi.responses import JSONResponse, RedirectResponse

from app.services.llm import open_provider
from app.services import llm
from app.pipeline import process_email
from app.schemas import EmailIn

router = APIRouter()
SCOPE = "https://www.googleapis.com/auth/gmail.readonly"
CALLBACK = "http://localhost:8000/auth/google/callback"
FRONTEND = "http://localhost:5173/"
_pending: dict[str, tuple[str, float]] = {}
_sessions: dict[str, tuple[str, float]] = {}
_lock = threading.Lock()
_sync_cache: dict[str, dict[str, dict]] = {}
_sync_busy: set[str] = set()
_sync_cancel: set[str] = set()


def configured() -> bool:
    return bool(os.getenv("GOOGLE_CLIENT_ID") and os.getenv("GOOGLE_CLIENT_SECRET")
                and os.getenv("GOOGLE_REDIRECT_URI", CALLBACK) == CALLBACK)


def local_only(request: WebRequest) -> None:
    if (request.url.hostname not in {"localhost", "127.0.0.1", "::1"}
            or not request.client or request.client.host not in {"127.0.0.1", "::1"}):
        raise HTTPException(403, "Gmail preview is available only on localhost")


def prune(now: float) -> None:
    for entries in (_pending, _sessions):
        for key in list(entries):
            if entries[key][1] <= now:
                del entries[key]
                if entries is _sessions:
                    _sync_cache.pop(key, None)


def fetch_json(request: Request) -> dict:
    try:
        with open_provider(request, timeout=20) as response:
            raw = response.read(1_000_001)
        if len(raw) > 1_000_000:
            raise ValueError("oversized")
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("invalid")
        return data
    except (HTTPError, URLError, OSError, ValueError, TypeError):
        raise HTTPException(502, "Google request failed. Reconnect Gmail and try again.") from None


@router.get("/auth/google/start")
def google_start(request: WebRequest):
    local_only(request)
    if not configured():
        raise HTTPException(503, "Google OAuth is not configured")
    state = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    with _lock:
        prune(time.time())
        if len(_pending) >= 100:
            raise HTTPException(429, "Too many pending connections")
        _pending[state] = (verifier, time.time() + 600)
    params = urlencode({
        "client_id": os.environ["GOOGLE_CLIENT_ID"], "redirect_uri": CALLBACK,
        "response_type": "code", "scope": SCOPE, "state": state,
        "code_challenge": challenge, "code_challenge_method": "S256",
        "prompt": "select_account",
    })
    response = RedirectResponse("https://accounts.google.com/o/oauth2/v2/auth?" + params, status_code=303)
    response.set_cookie("gmail_oauth_state", state, max_age=600, httponly=True, samesite="lax", path="/")
    response.headers["Cache-Control"] = "no-store"
    return response


@router.get("/auth/google/callback")
def google_callback(request: WebRequest, state: str = "", code: str = "", error: str = ""):
    local_only(request)
    cookie = request.cookies.get("gmail_oauth_state", "")
    if not state.isascii() or not cookie.isascii() or not state or not secrets.compare_digest(state, cookie):
        raise HTTPException(400, "Invalid OAuth state. Start the connection again.")
    with _lock:
        pending = _pending.pop(state, None)
    if not pending or pending[1] <= time.time() or error or not code:
        raise HTTPException(400, "Google connection expired or was declined. Start again.")
    if not configured():
        raise HTTPException(503, "Google OAuth is not configured")
    body = urlencode({
        "code": code, "client_id": os.environ["GOOGLE_CLIENT_ID"],
        "client_secret": os.environ["GOOGLE_CLIENT_SECRET"], "redirect_uri": CALLBACK,
        "grant_type": "authorization_code", "code_verifier": pending[0],
    }).encode()
    token = fetch_json(Request("https://oauth2.googleapis.com/token", data=body,
                               headers={"Content-Type": "application/x-www-form-urlencoded"}, method="POST"))
    access = token.get("access_token")
    if not isinstance(access, str) or not access or SCOPE not in str(token.get("scope", "")).split():
        raise HTTPException(502, "Google did not grant Gmail read access")
    session = secrets.token_urlsafe(32)
    lifetime = min(max(int(token.get("expires_in", 3600)), 1), 3600)
    with _lock:
        prune(time.time())
        if len(_sessions) >= 100:
            raise HTTPException(429, "Too many Gmail sessions")
        _sessions[session] = (access, time.time() + lifetime)
    response = RedirectResponse(FRONTEND + "?mail=connected", status_code=303)
    response.delete_cookie("gmail_oauth_state", path="/")
    response.set_cookie("gmail_session", session, max_age=lifetime, httponly=True, samesite="lax", path="/")
    response.headers["Cache-Control"] = "no-store"
    return response


def access_token(request: WebRequest) -> str | None:
    with _lock:
        prune(time.time())
        entry = _sessions.get(request.cookies.get("gmail_session", ""))
    return entry[0] if entry else None


@router.get("/mail/google/status")
def google_status(request: WebRequest):
    local_only(request)
    return JSONResponse({"configured": configured(), "connected": bool(access_token(request))},
                        headers={"Cache-Control": "no-store"})


@router.get("/mail/google/preview")
def google_preview(request: WebRequest):
    local_only(request)
    token = access_token(request)
    if not token:
        raise HTTPException(401, "Connect Gmail first")
    headers = {"Authorization": "Bearer " + token}
    listing = fetch_json(Request("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=5", headers=headers))
    messages = []
    for item in listing.get("messages", [])[:5]:
        message_id = quote(str(item["id"]), safe="")
        url = ("https://gmail.googleapis.com/gmail/v1/users/me/messages/" + message_id
               + "?format=metadata&metadataHeaders=From&metadataHeaders=Subject")
        data = fetch_json(Request(url, headers=headers))
        fields = {h["name"].lower(): h["value"] for h in data.get("payload", {}).get("headers", [])}
        messages.append({"id": item["id"], "sender": fields.get("from", ""),
                         "subject": fields.get("subject", "(No subject)")})
    return JSONResponse({"messages": messages}, headers={"Cache-Control": "no-store"})


@router.post("/mail/google/disconnect")
def google_disconnect(request: WebRequest):
    local_only(request)
    if request.headers.get("origin") not in {"http://localhost:5173", "http://localhost:8000"}:
        raise HTTPException(403, "Invalid origin")
    with _lock:
        session = request.cookies.get("gmail_session", "")
        _sessions.pop(session, None)
        _sync_cache.pop(session, None)
    response = JSONResponse({"connected": False}, headers={"Cache-Control": "no-store"})
    response.delete_cookie("gmail_session", path="/")
    return response


class SyncConsent(BaseModel):
    ai_consent: bool = False


class _TextOnly(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = 0

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.hidden += 1

    def handle_endtag(self, tag):
        if tag in {"script", "style"} and self.hidden:
            self.hidden -= 1

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def message_text(payload: dict, depth: int = 0) -> str:
    """Read inline text only. Never download attachments or render HTML."""
    if depth > 8 or not isinstance(payload, dict) or payload.get("filename"):
        return ""
    mime = payload.get("mimeType", "")
    body = payload.get("body") or {}
    if mime in {"text/plain", "text/html"} and isinstance(body, dict):
        encoded = body.get("data", "")
        if isinstance(encoded, str) and encoded:
            try:
                text = base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4)).decode("utf-8", "replace")
                if mime == "text/html":
                    parser = _TextOnly()
                    parser.feed(text)
                    text = " ".join(parser.parts)
                return text[:6000]
            except (ValueError, TypeError):
                return ""
    parts = payload.get("parts") or []
    if not isinstance(parts, list):
        return ""
    if mime == "multipart/alternative":
        parts = sorted(parts[:50], key=lambda p: 0 if isinstance(p, dict) and p.get("mimeType") == "text/plain" else 1)
        for part in parts:
            text = message_text(part, depth + 1)
            if text:
                return text
        return ""
    return "\n".join(filter(None, (message_text(p, depth + 1) for p in parts[:50])))[:6000]


@router.post("/mail/google/sync")
def google_sync(request: WebRequest, consent: SyncConsent):
    local_only(request)
    if request.headers.get("origin") not in {"http://localhost:5173", "http://localhost:8000"}:
        raise HTTPException(403, "Invalid origin")
    if not consent.ai_consent:
        raise HTTPException(400, "Consent to send email content to Adaption is required")
    if llm.mode() != "adaption" or not llm.enabled():
        raise HTTPException(503, "Configure live Adaption before syncing")
    session = request.cookies.get("gmail_session", "")
    with _lock:
        prune(time.time())
        entry = _sessions.get(session)
        if not entry:
            raise HTTPException(401, "Connect Gmail first")
        if session in _sync_busy:
            raise HTTPException(409, "A sync is already running")
        _sync_busy.add(session)
        cached = dict(_sync_cache.get(session, {}))
    try:
        headers = {"Authorization": "Bearer " + entry[0]}
        listing = fetch_json(Request(
            "https://gmail.googleapis.com/gmail/v1/users/me/messages?labelIds=INBOX&maxResults=10",
            headers=headers))
        ids = [str(item["id"]) for item in listing.get("messages", [])[:10] if item.get("id")]
        processed = 0
        failed = 0
        cancelled = False
        for message_id in ids:
            with _lock:
                if session in _sync_cancel or session not in _sessions or _sessions[session][1] <= time.time():
                    cancelled = True
                    break
            if message_id in cached or processed + failed >= 3:
                continue
            try:
                url = ("https://gmail.googleapis.com/gmail/v1/users/me/messages/"
                       + quote(message_id, safe="") + "?format=full")
                data = fetch_json(Request(url, headers=headers))
                payload = data.get("payload") or {}
                fields = {h["name"].lower(): h["value"] for h in payload.get("headers", [])}
                body = message_text(payload)
                if not body:
                    failed += 1
                    continue
                email = EmailIn(msg_id="gmail:" + message_id, sender=fields.get("from", "")[:320],
                                subject=fields.get("subject", "")[:500], body=body)
                with _lock:
                    if session in _sync_cancel or session not in _sessions:
                        cancelled = True
                        break
                result = process_email(email)
                if result.status != "processed" or not result.classification:
                    failed += 1
                    continue
                offer = result.extracted_offer
                cached[message_id] = {
                    "id": email.msg_id, "sender": email.sender, "subject": email.subject,
                    "body": email.body, "category": result.classification.category.value,
                    "confidence": result.classification.confidence,
                    "review_reason": getattr(result.classification, "reason", ""),
                    "offer": offer.model_dump(mode="json") if offer else None,
                    "suggested_reply": (result.agent_response.suggested_reply or "") if result.agent_response else "",
                }
                processed += 1
            except (HTTPException, KeyError, TypeError, ValueError):
                failed += 1
        with _lock:
            if session not in _sessions or _sessions[session][1] <= time.time():
                raise HTTPException(401, "Gmail session expired. Reconnect.")
            _sync_cache[session] = dict(list(cached.items())[-50:])
        return JSONResponse({"messages": [cached[i] for i in ids if i in cached],
                             "processed": processed, "failed": failed, "cancelled": cancelled},
                            headers={"Cache-Control": "no-store"})
    finally:
        with _lock:
            _sync_busy.discard(session)
            _sync_cancel.discard(session)


@router.post("/mail/google/sync/cancel")
def cancel_google_sync(request: WebRequest):
    local_only(request)
    if request.headers.get("origin") not in {"http://localhost:5173", "http://localhost:8000"}:
        raise HTTPException(403, "Invalid origin")
    session = request.cookies.get("gmail_session", "")
    with _lock:
        if session in _sync_busy:
            _sync_cancel.add(session)
    return JSONResponse({"cancel_requested": True}, headers={"Cache-Control": "no-store"})
