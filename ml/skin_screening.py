from __future__ import annotations

from functools import lru_cache
from io import BytesIO
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError
from skimage.feature import hog

MODEL_PATH = Path(__file__).resolve().parent / "artifacts" / "skin_image_classifier.joblib"
IMAGE_SIZE = (128, 128)
MAX_IMAGE_PIXELS = 25_000_000
SUPPORTED_FORMATS = {"JPEG", "PNG", "WEBP"}


class InvalidSkinImage(ValueError):
    """Raised when an uploaded file is not a supported, safely decodable image."""


class SkinModelNotConfigured(RuntimeError):
    """Raised when the trained skin-image model artifact is not available."""


def decode_skin_image(
    image_bytes: bytes,
    max_image_pixels: int = MAX_IMAGE_PIXELS,
) -> Image.Image:
    if not image_bytes:
        raise InvalidSkinImage("The uploaded image is empty.")

    try:
        with Image.open(BytesIO(image_bytes)) as source:
            if source.format not in SUPPORTED_FORMATS:
                raise InvalidSkinImage("Choose a JPG, PNG, or WebP image.")
            if source.width < 32 or source.height < 32:
                raise InvalidSkinImage("The image must be at least 32 by 32 pixels.")
            if source.width * source.height > max_image_pixels:
                raise InvalidSkinImage("The image dimensions are too large to process safely.")
            source.verify()

        with Image.open(BytesIO(image_bytes)) as source:
            return ImageOps.exif_transpose(source).convert("RGB")
    except InvalidSkinImage:
        raise
    except (Image.DecompressionBombError, Image.DecompressionBombWarning) as error:
        raise InvalidSkinImage("The image dimensions are too large to process safely.") from error
    except (UnidentifiedImageError, OSError, ValueError) as error:
        raise InvalidSkinImage("The uploaded file is not a valid JPG, PNG, or WebP image.") from error


def extract_features(image: Image.Image) -> np.ndarray:
    resized = ImageOps.fit(image.convert("RGB"), IMAGE_SIZE)
    rgb = np.asarray(resized, dtype=np.uint8)
    gray = np.asarray(resized.convert("L"), dtype=np.float32) / 255.0

    texture = hog(
        gray,
        orientations=9,
        pixels_per_cell=(16, 16),
        cells_per_block=(2, 2),
        block_norm="L2-Hys",
    )
    color = np.concatenate([
        np.histogram(rgb[:, :, channel], bins=16, range=(0, 256), density=True)[0]
        for channel in range(3)
    ])
    return np.concatenate((texture, color)).astype(np.float32, copy=False)


@lru_cache(maxsize=1)
def _load_artifact() -> dict[str, Any]:
    if not MODEL_PATH.is_file():
        raise SkinModelNotConfigured(
            "The skin-image model has not been trained. Run ml/train_skin_model.py first."
        )
    artifact = joblib.load(MODEL_PATH)
    if not isinstance(artifact, dict) or not {"model", "classes", "metrics"} <= artifact.keys():
        raise SkinModelNotConfigured("The skin-image model artifact is invalid.")
    return artifact


def explain_skin_category(category: str) -> str:
    normalized_category = category.casefold().replace("_", " ").replace("-", " ")
    if "melanoma" in normalized_category:
        meaning = (
            "Melanoma is a form of skin cancer, but this photo classifier cannot identify or "
            "rule out cancer. A new, changing, bleeding, or otherwise concerning spot needs "
            "assessment by a dermatologist or other qualified clinician."
        )
    elif any(term in normalized_category for term in ("basal cell", "squamous cell", "carcinoma")):
        meaning = (
            "This label refers to a type of skin cancer. An image match cannot identify cancer "
            "or determine whether a spot is benign or malignant. Have a concerning or changing "
            "spot assessed by a qualified clinician."
        )
    elif "actinic keratosis" in normalized_category:
        meaning = (
            "Actinic keratosis describes rough, sun-damaged skin and can require clinical "
            "assessment because some lesions can progress. A photo classifier cannot confirm "
            "this label or assess a lesion."
        )
    elif "acne" in normalized_category:
        meaning = (
            "Acne develops when hair follicles become blocked with oil and dead skin cells. It "
            "can appear as blackheads, whiteheads, or inflamed bumps. Similar-looking rashes "
            "have other causes, so a photo alone cannot confirm acne."
        )
    elif "eczema" in normalized_category or "dermatitis" in normalized_category:
        meaning = (
            "Eczema and dermatitis are names for inflammatory skin conditions that may cause "
            "dryness, itch, redness, or irritation. Triggers and treatment vary, and several "
            "other conditions can look similar in a photo."
        )
    elif "psoriasis" in normalized_category:
        meaning = (
            "Psoriasis is a long-term inflammatory condition that can cause well-defined, "
            "scaly patches. Appearance varies, and a photo cannot confirm psoriasis or distinguish "
            "it from other causes of scaling."
        )
    elif "rosacea" in normalized_category:
        meaning = (
            "Rosacea may cause persistent facial redness, flushing, or acne-like bumps. Other "
            "conditions can look similar, so a photo match does not confirm rosacea."
        )
    elif "fung" in normalized_category or "ringworm" in normalized_category:
        meaning = (
            "Fungal skin infections can cause rashes with different shapes and locations, and "
            "some can spread. Many non-fungal conditions look similar; a clinician can assess "
            "the cause and appropriate treatment."
        )
    elif any(term in normalized_category for term in ("mole", "nevus", "naevus")):
        meaning = (
            "Moles are common skin growths. This classifier cannot determine whether a mole is "
            "benign. Ask a clinician to assess a new, changing, irregular, bleeding, or concerning spot."
        )
    elif "vitiligo" in normalized_category:
        meaning = (
            "Vitiligo can cause patches of skin to lose pigment. Other conditions can also change "
            "skin color, so this image match cannot confirm vitiligo or its cause."
        )
    elif "urticaria" in normalized_category or "hives" in normalized_category:
        meaning = (
            "Urticaria (hives) often causes raised, itchy welts that may come and go. A photo "
            "cannot establish the trigger or confirm the cause. Seek emergency help for trouble "
            "breathing or swelling of the tongue or throat."
        )
    elif "wart" in normalized_category or "molluscum" in normalized_category:
        meaning = (
            "Warts and molluscum are viral skin growths that can have different appearances. "
            "Other growths can look similar, and this photo match does not confirm the cause."
        )
    elif "impetigo" in normalized_category:
        meaning = (
            "Impetigo is a contagious bacterial skin infection that can cause sores or crusting. "
            "A photo cannot confirm a bacterial infection; a clinician can assess it, especially "
            "if it is spreading or accompanied by fever."
        )
    elif "scabies" in normalized_category:
        meaning = (
            "Scabies is an infestation that often causes intense itching and can spread through "
            "close contact. A photo alone cannot confirm it; a clinician can assess symptoms "
            "and exposure."
        )
    elif "chickenpox" in normalized_category or "varicella" in normalized_category:
        meaning = (
            "Chickenpox (varicella) can cause an itchy blister-like rash. Other illnesses can "
            "look similar, and this image match cannot confirm the cause. Contact a clinician "
            "for advice, particularly for people at higher risk."
        )
    else:
        meaning = (
            "This is the closest matching category in the model's training labels. The model "
            "compares overall image color and texture; it does not inspect a lesion medically, "
            "confirm a condition, or assess severity."
        )

    return meaning


def screen_skin_image(image_bytes: bytes) -> dict[str, Any]:
    image = decode_skin_image(image_bytes)
    features = extract_features(image).reshape(1, -1)
    artifact = _load_artifact()
    scores = np.asarray(artifact["model"].decision_function(features)).reshape(-1)
    classes = list(artifact["classes"])
    if scores.size != len(classes):
        raise SkinModelNotConfigured("The skin-image model returned an invalid result.")

    top_indices = np.argsort(scores)[::-1][:3]
    top_category = str(classes[top_indices[0]])
    explanation = explain_skin_category(top_category)
    return {
        "explanation": (
            f'The closest model category is "{top_category}". {explanation} '
            "This is an experimental image match, not a diagnosis."
        ),
        "details": {
            "finding": f'Top matching training label: "{top_category}".',
            "about_label": explanation,
            "how_model_works": (
                "The classifier compares color histograms and texture patterns in the whole "
                "resized photo with examples from its labeled training dataset. It does not "
                "mark or identify a specific spot in the image."
            ),
            "limitations": (
                "This experimental model has not been clinically validated. Lighting, camera "
                "quality, skin tone, image framing, and conditions with similar appearances can "
                "affect the match. The ranked labels and model scores are not probabilities."
            ),
            "next_steps": [
                "Use the result only as general information, not to self-diagnose or choose treatment.",
                "Ask a qualified clinician to assess a new, changing, painful, bleeding, spreading, or concerning skin problem.",
                "Seek urgent care for rapidly worsening symptoms, fever with a spreading rash, or a severe allergic reaction.",
            ],
        },
        "matches": [
            {"category": str(classes[index]), "relative_score": round(float(scores[index]), 4)}
            for index in top_indices
        ],
        "evaluation": {
            "held_out_accuracy": float(artifact["metrics"]["accuracy"]),
            "held_out_balanced_accuracy": float(artifact["metrics"]["balanced_accuracy"]),
            "test_samples": int(artifact["metrics"]["test_samples"]),
        },
        "model": "experimental-skin-image-classifier",
        "disclaimer": (
            "Research prototype only; not clinically validated. These image categories are "
            "not a diagnosis. Consult a qualified healthcare professional."
        ),
    }
