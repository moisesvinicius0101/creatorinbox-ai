import os
import sys
import unittest
from http.cookies import SimpleCookie
from pathlib import Path
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import HTTPException
from starlette.requests import Request
from app import google_mail as gmail


def request(cookie="", host="localhost", origin=None):
    headers = [(b"host", host.encode()), (b"cookie", cookie.encode())]
    if origin:
        headers.append((b"origin", origin.encode()))
    return Request({"type": "http", "scheme": "http", "server": ("localhost", 8000),
                    "client": ("127.0.0.1", 12345), "method": "GET", "path": "/",
                    "query_string": b"", "headers": headers})


class TestGmailOAuth(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, {"GOOGLE_CLIENT_ID": "test-client",
            "GOOGLE_CLIENT_SECRET": "test-secret", "GOOGLE_REDIRECT_URI": gmail.CALLBACK})
        self.env.start()
        self.addCleanup(self.env.stop)
        gmail._pending.clear()
        gmail._sessions.clear()

    def test_start_and_callback(self):
        response = gmail.google_start(request())
        query = parse_qs(urlparse(response.headers["location"]).query)
        self.assertEqual(query["scope"], [gmail.SCOPE])
        self.assertEqual(query["code_challenge_method"], ["S256"])
        state = query["state"][0]
        with patch.object(gmail, "fetch_json", return_value={
            "access_token": "test-token", "scope": gmail.SCOPE, "expires_in": 3600
        }):
            callback = gmail.google_callback(request("gmail_oauth_state=" + state), state, "test-code")
        cookies = SimpleCookie()
        for header in callback.headers.getlist("set-cookie"):
            cookies.load(header)
        session = cookies["gmail_session"].value
        self.assertTrue(cookies["gmail_session"]["httponly"])
        self.assertEqual(gmail.access_token(request("gmail_session=" + session)), "test-token")
        self.assertNotIn(state, gmail._pending)

    def test_rejects_wrong_state_and_remote_host(self):
        with self.assertRaises(HTTPException):
            gmail.google_callback(request("gmail_oauth_state=wrong"), "different", "test-code")
        with self.assertRaises(HTTPException):
            gmail.google_start(request(host="example.com"))

    def test_disconnect_requires_local_origin(self):
        with self.assertRaises(HTTPException):
            gmail.google_disconnect(request(origin="https://example.com"))
        self.assertEqual(gmail.google_disconnect(request(origin="http://localhost:5173")).status_code, 200)
