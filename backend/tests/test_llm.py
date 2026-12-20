import io
import json
import os
import ssl
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.schemas import Classification, EmailIn
from app.services import classifier, llm, offer_extractor


class TestAdaption(unittest.TestCase):
    def setUp(self):
        self.mode_patch = patch.dict(os.environ, {"AI_MODE": "auto"})
        self.mode_patch.start()
        self.addCleanup(self.mode_patch.stop)
        self.email = EmailIn(msg_id="synthetic", body="A brand collaboration offer")

    def test_tls_verification_enabled(self):
        self.assertEqual(llm.tls_context.verify_mode, ssl.CERT_REQUIRED)
        self.assertTrue(llm.tls_context.check_hostname)

    @patch.dict(os.environ, {"ADAPTION_API_KEY": "test-credential"})
    def test_structured_response_and_private_header(self):
        body = {"status": "completed", "output": [{"type": "message", "content": [
            {"type": "output_text", "text": '{"category":"OPPORTUNITY","confidence":0.9,"reason":"Brand partnership request."}'}
        ]}]}
        with patch.object(llm, "open_provider", return_value=io.BytesIO(json.dumps(body).encode())) as call:
            result = classifier.classify(self.email)
        self.assertEqual(result.category.value, "OPPORTUNITY")
        request = call.call_args.args[0]
        self.assertEqual(request.get_header("Authorization"), "Bearer test-credential")
        self.assertNotIn(b"test-credential", request.data)
        self.assertFalse(json.loads(request.data)["store"])

    @patch.dict(os.environ, {"ADAPTION_API_KEY": "test-credential"})
    def test_error_does_not_expose_provider_details(self):
        error = HTTPError(llm.ENDPOINT, 401, "test-credential", {}, None)
        with patch.object(llm, "open_provider", side_effect=error):
            with self.assertRaisesRegex(RuntimeError, "^Adaption authorization failed"):
                llm.complete_json("classify", self.email, Classification)

    @patch.dict(os.environ, {"ADAPTION_API_KEY": "test-credential"})
    def test_invalid_json_is_rejected(self):
        body = {"output": [{"type": "message", "content": [{"type": "output_text", "text": "invalid"}]}]}
        with patch.object(llm, "open_provider", return_value=io.BytesIO(json.dumps(body).encode())):
            with self.assertRaises(RuntimeError):
                llm.complete_json("classify", self.email, Classification)

    @patch.dict(os.environ, {"AI_MODE": "demo", "ADAPTION_API_KEY": "test-credential"})
    def test_demo_mode_never_calls_provider(self):
        with patch.object(llm, "open_provider") as call:
            self.assertEqual(classifier.classify(self.email).category.value, "OPPORTUNITY")
        call.assert_not_called()

    @patch.dict(os.environ, {"AI_MODE": "auto", "ADAPTION_API_KEY": ""})
    def test_offline_rules(self):
        self.assertFalse(llm.enabled())
        self.assertEqual(classifier.classify(self.email).category.value, "OPPORTUNITY")
        self.assertIn("offer_amount", offer_extractor.extract(self.email).missing_fields)
