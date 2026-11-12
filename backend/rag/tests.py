from django.test import TestCase
from .service import RAGService


class RAGServiceTestCase(TestCase):
    def test_general_query(self):
        result = RAGService.answer_query("Tell me about FreeFinance platform")
        self.assertIn("response", result)
        self.assertIn("sources", result)
        self.assertTrue(len(result["response"]) > 0)
