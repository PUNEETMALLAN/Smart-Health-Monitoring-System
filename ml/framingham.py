from __future__ import annotations

import numpy as np

FEATURE_COLUMNS = (
    "male",
    "age",
    "currentSmoker",
    "cigsPerDay",
    "BPMeds",
    "prevalentStroke",
    "prevalentHyp",
    "diabetes",
    "totChol",
    "sysBP",
    "diaBP",
    "BMI",
    "heartRate",
    "glucose",
)


def health_data_to_features(data) -> np.ndarray:
    """Convert the API's health fields to the Framingham feature order."""
    return np.asarray(
        [[
            int(data.gender == 0),
            data.age,
            data.smoking,
            data.cigs_per_day,
            data.bp_meds,
            data.prevalent_stroke,
            data.prevalent_hyp,
            data.diabetes,
            data.tot_chol,
            data.systolic_bp,
            data.diastolic_bp,
            data.bmi,
            data.heart_rate,
            data.blood_sugar,
        ]],
        dtype=float,
    )
