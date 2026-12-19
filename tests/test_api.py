import unittest

from devtools.demo_api import EmailIn, health, process


class ApiTests(unittest.TestCase):
    def test_health(self):
        self.assertEqual(health()["status"], "ok")

    def test_opportunity(self):
        result = process(EmailIn(msg_id="test", sender="Demo", subject="Campaign collaboration", body="A sample offer"))
        self.assertEqual(result["classification"]["category"], "OPPORTUNITY")
        self.assertTrue(result["agent_response"]["suggested_reply"])

    def test_other(self):
        result = process(EmailIn(msg_id="test", sender="Demo", subject="Newsletter", body="Weekly news"))
        self.assertEqual(result["classification"]["category"], "OTHER")
        self.assertFalse(result["agent_response"]["suggested_reply"])


if __name__ == "__main__":
    unittest.main()
