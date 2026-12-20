
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.pipeline import process_email
from app.schemas import EmailIn


def run(body, subject="test"):
    return process_email(EmailIn(msg_id="t1", subject=subject, body=body))


class TestPipeline(unittest.TestCase):
    def setUp(self):
        self.mode_patch = patch.dict(os.environ, {"AI_MODE": "demo"})
        self.mode_patch.start()
        self.addCleanup(self.mode_patch.stop)

    def test_spam_is_ignored(self):
        r = run("Click here to claim your gift card")
        self.assertEqual(r.agent_response.action, "ignored")

    def test_complete_offer_gets_reply(self):
        r = run("We offer $2,000 for two Instagram videos. Deadline December 30.")
        self.assertTrue(r.extracted_offer.is_valid)
        self.assertEqual(r.agent_response.action, "reply_drafted")

    def test_incomplete_offer_lists_missing_fields(self):
        r = run("We would love a partnership on TikTok.")
        self.assertIn("offer_amount", r.extracted_offer.missing_fields)

    def test_html_is_cleaned(self):
        r = run("<p>We offer <b>$500</b> for a post. Deadline March 3.</p>")
        self.assertEqual(r.extracted_offer.offer_amount, 500)
