import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.schemas import Category, EmailIn
from app.services import classifier
from app.pipeline import process_email


class TestClassificationReview(unittest.TestCase):
    def test_giveaway_is_not_a_creator_offer(self):
        email = EmailIn(msg_id="giveaway", subject="Win a lifetime account", body="Enter our giveaway today.")
        wrong = classifier.ReviewClassification(category=Category.OPPORTUNITY, confidence=.95,
                                                  reason="A promotional offer.")
        with patch.object(classifier.llm, "enabled", return_value=True), \
             patch.object(classifier.llm, "complete_json", return_value=wrong):
            result = classifier.classify(email)
        self.assertEqual(result.category, Category.OTHER)
        self.assertIn("giveaway", result.reason)

    def test_paid_partnership_can_include_giveaway(self):
        email = EmailIn(msg_id="offer", subject="Creator partnership",
                        body="We sponsor two videos for $2000 about our giveaway.")
        with patch.object(classifier.llm, "enabled", return_value=False):
            result = process_email(email)
        self.assertEqual(result.classification.category, Category.OPPORTUNITY)
        self.assertIn("partnership", result.classification.reason)

    def test_local_newsletter_and_phishing(self):
        with patch.object(classifier.llm, "enabled", return_value=False):
            promo = classifier.classify(EmailIn(msg_id="p", subject="Summer sale", body="Discounts this week."))
            scam = classifier.classify(EmailIn(msg_id="s", body="Click here to verify your password."))
        self.assertEqual(promo.category, Category.OTHER)
        self.assertEqual(scam.category, Category.SPAM)
