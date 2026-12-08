from __future__ import annotations

import base64
import json
from typing import Any, Literal

GROQ_VISION_MODEL = "qwen/qwen3.8-27b"
ImageKind = Literal["skin", "bone-xray"]


class InvalidVisionAnalysis(ValueError):
    """Raised when the vision model returns an incomplete or invalid analysis."""


def _image_data_url(image_bytes: bytes) -> str:
    if image_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        mime_type = "image/png"
    elif image_bytes.startswith(b"\xff\xd8\xff"):
        mime_type = "image/jpeg"
    elif image_bytes.startswith(b"RIFF") and image_bytes[8:12] == b"WEBP":
        mime_type = "image/webp"
    else:
        raise ValueError("The uploaded image format could not be identified.")

    encoded_image = base64.b64encode(image_bytes).decode("ascii")
    return f"data:{mime_type};base64,{encoded_image}"


def _screening_prompt(image_kind: ImageKind) -> str:
    if image_kind == "skin":
        focus = (
            "This is intended to be a skin photo. First describe the actual visible skin area: "
            "color changes, bumps, scaling, border, and distribution. Give the most likely "
            "non-diagnostic description of the visible concern, not a confirmed disease, and "
            "never identify cancer. Do not call a recognizable, reasonably focused skin photo "
            "unclear just because you cannot diagnose its cause. Use Indeterminate only if the "
            "image is not a skin photo or is technically unusable (for example, severely blurred, "
            "too dark, or the area is too small to inspect)."
        )
    else:
        focus = (
            "This is intended to be a musculoskeletal bone X-ray, not a dental X-ray. Inspect "
            "the visible bones and alignment and describe any specific visible possible "
            "abnormality, such as a cortical break, displaced fragment, or unusual joint "
            "alignment, only when actually visible. Never say a fracture is confirmed or ruled "
            "out. Identify the visible body part and suspected bone/region when possible. Do not "
            "call a recognizable, reasonably exposed X-ray unclear solely because certainty is "
            "impossible. Use Indeterminate only if this is not a musculoskeletal X-ray or it is "
            "technically uninterpretable (for example, severely blurred, mostly obscured, or "
            "cropped so the relevant anatomy is absent)."
        )

    return (
        f"{focus} Analyze the uploaded image itself; do not give a generic disclaimer instead of "
        "describing visible findings. Set Image Status to Abnormal when a possible visible concern "
        "is present, Normal when the image is assessable and no obvious concern is visible, and "
        "Indeterminate only under the technical/image-type conditions described above. Normal "
        "means no obvious concern visible in this image, not that disease or injury is ruled out. "
        "Return only a JSON object with exactly these keys: "
        "image_status (string, exactly Normal, Abnormal, or Indeterminate), "
        "detected_condition (string describing a possible finding, never a confirmed diagnosis), "
        "priority_level (string, exactly Critical, High, Medium, or Low; this is a suggested "
        "review priority and not clinical triage), confidence_score (integer from 0 to 100 "
        "representing only your uncalibrated image-label estimate, not a probability), "
        "abnormality_location (string; a visible skin region for skin photos or suspected bone "
        "and region for X-rays; say 'Unclear from this image' when uncertain and 'No abnormality "
        "identified' only when status is Normal), ai_explanation (short plain-language explanation "
        "of visible image evidence and uncertainty), recommended_action (one concise suggestion "
        "for how soon to seek professional review, not treatment or medication advice). "
        "Use Critical only for an apparent immediate emergency in the image; otherwise never "
        "infer urgency from an image alone. Use conservative confidence estimates; the confidence "
        "score is not calibrated clinical accuracy or a probability. This is an AI screening "
        "estimate, not a diagnosis; advise professional interpretation."
    )


def _validate_analysis(value: Any) -> dict[str, Any]:
    required_strings = (
        "image_status",
        "detected_condition",
        "priority_level",
        "abnormality_location",
        "ai_explanation",
        "recommended_action",
    )
    if not isinstance(value, dict):
        raise InvalidVisionAnalysis("The vision model response was not a JSON object.")

    if value.get("image_status") not in {"Normal", "Abnormal", "Indeterminate"}:
        raise InvalidVisionAnalysis("The vision model returned an invalid image status.")
    if value.get("priority_level") not in {"Critical", "High", "Medium", "Low"}:
        raise InvalidVisionAnalysis("The vision model returned an invalid priority level.")
    for key in required_strings:
        if not isinstance(value.get(key), str) or not value[key].strip():
            raise InvalidVisionAnalysis(f"The vision model response is missing {key}.")
    confidence_score = value.get("confidence_score")
    if (
        isinstance(confidence_score, bool)
        or not isinstance(confidence_score, int)
        or not 0 <= confidence_score <= 100
    ):
        raise InvalidVisionAnalysis("The vision model returned an invalid confidence score.")
    return {
        key: value[key]
        for key in (*required_strings[:3], "confidence_score", *required_strings[3:])
    }


def analyze_medical_image(
    groq_client: Any,
    image_bytes: bytes,
    image_kind: ImageKind,
) -> dict[str, Any]:
    completion = groq_client.chat.completions.create(
        model=GROQ_VISION_MODEL,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a medical-image screening assistant. Analyze the actual supplied "
                    "image and describe concrete visible evidence before discussing uncertainty. "
                    "Do not diagnose or claim certainty. Do not use uncertainty as a reason to "
                    "avoid reporting features that are visible. Return valid JSON."
                ),
            },
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": _screening_prompt(image_kind)},
                    {
                        "type": "image_url",
                        "image_url": {"url": _image_data_url(image_bytes)},
                    },
                ],
            },
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
        max_completion_tokens=1200,
    )
    response_content = completion.choices[0].message.content
    if not response_content:
        raise InvalidVisionAnalysis("The vision model returned an empty response.")

    try:
        response_data = json.loads(response_content)
    except json.JSONDecodeError as error:
        raise InvalidVisionAnalysis("The vision model response was not valid JSON.") from error
    return _validate_analysis(response_data)
