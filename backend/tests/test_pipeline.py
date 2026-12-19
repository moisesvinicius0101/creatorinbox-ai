
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.pipeline import process_email
from app.schemas import EmailIn


def run(body, subject="test"):
    return process_email(EmailIn(msg_id="t1", subject=subject, body=body))


def test_spam_is_ignored():
    r = run("Click here to claim your gift card")
    assert r.agent_response.action == "ignored"


def test_complete_offer_gets_reply():
    r = run("We offer $2,000 for two Instagram videos. Deadline December 30.")
    assert r.extracted_offer.is_valid
    assert r.agent_response.action == "reply_drafted"


def test_incomplete_offer_lists_missing_fields():
    r = run("We would love a partnership on TikTok.")
    assert "offer_amount" in r.extracted_offer.missing_fields


def test_html_is_cleaned():
    r = run("<p>We offer <b>$500</b> for a post. Deadline March 3.</p>")
    assert r.extracted_offer.offer_amount == 500