import csv
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

import joblib
import numpy as np

from ml.framingham import FEATURE_COLUMNS, health_data_to_features
from ml.train_model import _load_dataset, train


class FraminghamModelTests(unittest.TestCase):
    def _write_dataset(self, root: Path) -> None:
        dataset_path = root / "framingham.csv"
        with dataset_path.open("w", newline="", encoding="utf-8") as dataset_file:
            writer = csv.DictWriter(
                dataset_file,
                fieldnames=[*FEATURE_COLUMNS, "TenYearCHD"],
            )
            writer.writeheader()
            for index in range(60):
                row = {
                    column: index % 2 if column in {
                        "male",
                        "currentSmoker",
                        "BPMeds",
                        "prevalentStroke",
                        "prevalentHyp",
                        "diabetes",
                    } else 0
                    for column in FEATURE_COLUMNS
                }
                row.update({
                    "age": 40 + index % 25,
                    "cigsPerDay": index % 20,
                    "totChol": 180 + index,
                    "sysBP": 110 + index,
                    "diaBP": 70 + index % 20,
                    "BMI": 20 + index % 15,
                    "heartRate": 60 + index % 30,
                    "glucose": 80 + index,
                    "TenYearCHD": index % 2,
                })
                writer.writerow(row)
            writer.writerow({**{column: "" for column in FEATURE_COLUMNS}, "TenYearCHD": 1})

    def test_api_fields_map_to_framingham_feature_order(self):
        data = SimpleNamespace(
            age=52,
            gender=0,
            smoking=1,
            cigs_per_day=10,
            bp_meds=1,
            prevalent_stroke=0,
            prevalent_hyp=1,
            diabetes=0,
            tot_chol=220,
            systolic_bp=135,
            diastolic_bp=85,
            bmi=27.5,
            heart_rate=72,
            blood_sugar=100,
        )

        features = health_data_to_features(data)

        self.assertEqual(features.shape, (1, len(FEATURE_COLUMNS)))
        self.assertTrue(np.array_equal(
            features[0],
            [1, 52, 1, 10, 1, 0, 1, 0, 220, 135, 85, 27.5, 72, 100],
        ))

    def test_loader_excludes_incomplete_rows_and_training_saves_usable_model(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            self._write_dataset(root)

            features, labels = _load_dataset(root)
            self.assertEqual(features.shape, (60, len(FEATURE_COLUMNS)))
            self.assertEqual(set(labels.tolist()), {0, 1})

            artifact_path = root / "model.joblib"
            metrics = train(root, artifact_path)
            artifact = joblib.load(artifact_path)

        self.assertEqual(artifact["feature_columns"], FEATURE_COLUMNS)
        self.assertEqual(metrics["train_samples"] + metrics["test_samples"], 60)
        self.assertIn("roc_auc", metrics)
        self.assertIn("brier_score", metrics)
        self.assertEqual(
            artifact["model"].predict(artifact["scaler"].transform(features[:1])).shape,
            (1,),
        )


if __name__ == "__main__":
    unittest.main()
