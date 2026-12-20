import base64
import sys
import time
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import HTTPException
from starlette.requests import Request
from app import google_mail as gmail
from app.schemas import Classification, Category, EmailResult


def request(origin="http://localhost:5173"):
    return Request({"type": "http", "scheme": "http", "server": ("localhost", 8000),
        "client": ("127.0.0.1", 1234), "method": "POST", "path": "/mail/google/sync",
        "query_string": b"", "headers": [(b"host", b"localhost"),
            (b"origin", origin.encode()), (b"cookie", b"gmail_session=test-session")]})


class TestGoogleSync(unittest.TestCase):
    def setUp(self):
        gmail._sessions.clear()
        gmail._sync_cache.clear()
        gmail._sync_busy.clear()
        gmail._sync_cancel.clear()
        gmail._sessions["test-session"] = ("test-access", time.time() + 1000)

    def test_consent_required_before_fetch(self):
        with patch.object(gmail, "fetch_json") as fetch:
            with self.assertRaises(HTTPException):
                gmail.google_sync(request(), gmail.SyncConsent(ai_consent=False))
            with self.assertRaises(HTTPException):
                gmail.google_sync(request("https://example.com"), gmail.SyncConsent(ai_consent=True))
            fetch.assert_not_called()

    def test_text_and_attachment_handling(self):
        encoded = base64.urlsafe_b64encode(b"Hello").decode().rstrip("=")
        plain = {"mimeType": "text/plain", "body": {"data": encoded}}
        self.assertEqual(gmail.message_text(plain), "Hello")
        self.assertEqual(gmail.message_text({**plain, "filename": "file.txt"}), "")
        html = base64.urlsafe_b64encode(b"<p>Hello</p><script>bad()</script>").decode()
        self.assertEqual(gmail.message_text({"mimeType": "text/html", "body": {"data": html}}).strip(), "Hello")

    def test_deduplicates_successful_messages(self):
        encoded = base64.urlsafe_b64encode(b"Brand offer").decode()
        def fetch(req):
            if "messages?" in req.full_url:
                return {"messages": [{"id": "one"}]}
            return {"payload": {"mimeType": "text/plain", "body": {"data": encoded},
                "headers": [{"name": "Subject", "value": "Offer"}]}}
        result = EmailResult(msg_id="gmail:one", status="processed",
                             classification=Classification(category=Category.OTHER, confidence=.9))
        with patch.object(gmail.llm, "mode", return_value="adaption"), \
             patch.object(gmail.llm, "enabled", return_value=True), \
             patch.object(gmail, "fetch_json", side_effect=fetch), \
             patch.object(gmail, "process_email", return_value=result) as process:
            gmail.google_sync(request(), gmail.SyncConsent(ai_consent=True))
            gmail.google_sync(request(), gmail.SyncConsent(ai_consent=True))
            process.assert_called_once()

    def test_new_arrival_is_processed_on_next_sync(self):
        encoded = base64.urlsafe_b64encode(b"Brand offer").decode()
        inbox = [{"id": "first"}]
        def fetch(req):
            if "messages?" in req.full_url:
                return {"messages": list(inbox)}
            return {"payload": {"mimeType": "text/plain", "body": {"data": encoded}, "headers": []}}
        def process(email):
            return EmailResult(msg_id=email.msg_id, status="processed",
                               classification=Classification(category=Category.OTHER, confidence=.8))
        with patch.object(gmail.llm, "mode", return_value="adaption"), \
             patch.object(gmail.llm, "enabled", return_value=True), \
             patch.object(gmail, "fetch_json", side_effect=fetch), \
             patch.object(gmail, "process_email", side_effect=process) as call:
            gmail.google_sync(request(), gmail.SyncConsent(ai_consent=True))
            inbox.insert(0, {"id": "new"})
            response = gmail.google_sync(request(), gmail.SyncConsent(ai_consent=True))
            self.assertEqual(call.call_count, 2)
            import json
            self.assertEqual(json.loads(response.body)["processed"], 1)
