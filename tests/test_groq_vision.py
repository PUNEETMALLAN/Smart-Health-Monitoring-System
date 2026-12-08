import base64
import io
import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image

from backend import main
from backend.groq_vision import (
    GROQ_VISION_MODEL,
    InvalidVisionAnalysis,
    analyze_medical_image,
)


def _analysis_payload():
    return {
        "image_status": "Abnormal",
        "detected_condition": "Possible area of skin irritation.",
        "priority_level": "Medium",
        "confidence_score": 72,
        "abnormality_location": "Central area of the visible skin region.",
        "ai_explanation": "A discolored area is visible; a photo cannot confirm its cause.",
        "recommended_action": "Arrange a non-urgent review with a healthcare professional.",
    }


class _FakeGroqClient:
    def __init__(self, content):
        self.content = content
        self.request = None
        self.chat = SimpleNamespace(
            completions=SimpleNamespace(create=self._create_completion)
        )

    def _create_completion(self, **request):
        self.request = request
        message = SimpleNamespace(content=self.content)
        choice = SimpleNamespace(message=message)
        return SimpleNamespace(choices=[choice])


class GroqVisionTests(unittest.TestCase):
    @staticmethod
    def _png_bytes():
        buffer = io.BytesIO()
        Image.new("RGB", (64, 64), color="white").save(buffer, format="PNG")
        return buffer.getvalue()

    def test_sends_skin_image_to_groq_with_skin_specific_prompt(self):
        client = _FakeGroqClient(json.dumps(_analysis_payload()))
        image_bytes = b"\x89PNG\r\n\x1a\nexample"

        result = analyze_medical_image(client, image_bytes, "skin")

        self.assertEqual(result["image_status"], "Abnormal")
        self.assertEqual(result["confidence_score"], 72)
        self.assertEqual(set(result), {
            "image_status",
            "detected_condition",
            "priority_level",
            "confidence_score",
            "abnormality_location",
            "ai_explanation",
            "recommended_action",
        })
        self.assertEqual(client.request["model"], GROQ_VISION_MODEL)
        user_content = client.request["messages"][1]["content"]
        self.assertIn("skin photo", user_content[0]["text"])
        self.assertIn("Do not call a recognizable, reasonably focused skin photo unclear", user_content[0]["text"])
        self.assertIn("Normal when the image is assessable", user_content[0]["text"])
        self.assertIn("Indeterminate only under the technical/image-type conditions", user_content[0]["text"])
        image_url = user_content[1]["image_url"]["url"]
        self.assertTrue(image_url.startswith("data:image/png;base64,"))
        self.assertEqual(
            base64.b64decode(image_url.split(",", maxsplit=1)[1]),
            image_bytes,
        )

    def test_xray_prompt_cautions_against_diagnosis(self):
        client = _FakeGroqClient(json.dumps(_analysis_payload()))

        analyze_medical_image(client, b"\xff\xd8\xffexample", "bone-xray")

        prompt = client.request["messages"][1]["content"][0]["text"]
        self.assertIn("musculoskeletal bone X-ray", prompt)
        self.assertIn("Do not call a recognizable, reasonably exposed X-ray unclear", prompt)
        self.assertIn("abnormality_location", prompt)
        self.assertIn("Never say a fracture is confirmed or ruled out", prompt)

    def test_rejects_incomplete_model_response(self):
        client = _FakeGroqClient(json.dumps({"summary": "Incomplete."}))

        with self.assertRaises(InvalidVisionAnalysis):
            analyze_medical_image(client, b"\xff\xd8\xffexample", "skin")

    def test_rejects_out_of_range_confidence_and_invalid_priority(self):
        payload = _analysis_payload()
        payload["confidence_score"] = 101
        client = _FakeGroqClient(json.dumps(payload))

        with self.assertRaises(InvalidVisionAnalysis):
            analyze_medical_image(client, b"\xff\xd8\xffexample", "skin")

        payload = _analysis_payload()
        payload["priority_level"] = "Urgent"
        client = _FakeGroqClient(json.dumps(payload))
        with self.assertRaises(InvalidVisionAnalysis):
            analyze_medical_image(client, b"\xff\xd8\xffexample", "skin")

    def test_rejects_unknown_image_format(self):
        client = _FakeGroqClient(json.dumps(_analysis_payload()))

        with self.assertRaises(ValueError):
            analyze_medical_image(client, b"not an image", "skin")

    def test_skin_endpoint_returns_groq_analysis(self):
        client = _FakeGroqClient(json.dumps(_analysis_payload()))
        with patch("backend.main.client", client):
            response = TestClient(main.app).post(
                "/screen-skin-image",
                files={"file": ("skin.png", self._png_bytes(), "image/png")},
            )

        self.assertEqual(response.status_code, 200)
        self.assertNotIn("analysis_provider", response.json())
        self.assertEqual(
            response.json()["ai_analysis"]["detected_condition"],
            "Possible area of skin irritation.",
        )

    def test_xray_endpoint_uses_groq_analysis(self):
        client = _FakeGroqClient(json.dumps(_analysis_payload()))
        with patch("backend.main.client", client):
            response = TestClient(main.app).post(
                "/screen-bone-xray",
                files={"file": ("xray.png", self._png_bytes(), "image/png")},
            )

        self.assertEqual(response.status_code, 200)
        self.assertNotIn("analysis_provider", response.json())
        self.assertEqual(
            response.json()["ai_analysis"]["abnormality_location"],
            "Central area of the visible skin region.",
        )
        self.assertIn("X-ray", client.request["messages"][1]["content"][0]["text"])


if __name__ == "__main__":
    unittest.main()
