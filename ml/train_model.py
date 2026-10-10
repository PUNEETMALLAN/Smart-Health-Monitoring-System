from __future__ import annotations

import argparse
import csv
from collections import Counter
from pathlib import Path

import joblib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    brier_score_loss,
    classification_report,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from ml.framingham import FEATURE_COLUMNS

DATASET_REF = "aasheesh200/framingham-heart-study-dataset"
TARGET_COLUMN = "TenYearCHD"
MODEL_PATH = Path(__file__).resolve().parent / "artifacts" / "framingham_heart_model.joblib"


def _dataset_root(dataset_root: Path | None) -> Path:
    if dataset_root is not None:
        return dataset_root

    import kagglehub

    return Path(kagglehub.dataset_download(DATASET_REF))


def _find_dataset_csv(dataset_root: Path) -> Path:
    required_columns = set(FEATURE_COLUMNS) | {TARGET_COLUMN}
    candidates = []
    for csv_path in sorted(dataset_root.rglob("*.csv")):
        with csv_path.open("r", newline="", encoding="utf-8-sig") as csv_file:
            reader = csv.reader(csv_file)
            headers = next(reader, [])
        if required_columns <= {header.strip() for header in headers}:
            candidates.append(csv_path)
    if len(candidates) != 1:
        raise ValueError(
            f"Expected one CSV with the Framingham features and {TARGET_COLUMN} below "
            f"{dataset_root}, found {len(candidates)}."
        )
    return candidates[0]


def _load_dataset(dataset_root: Path) -> tuple[np.ndarray, np.ndarray]:
    dataset_csv = _find_dataset_csv(dataset_root)
    features: list[list[float]] = []
    labels: list[int] = []
    with dataset_csv.open("r", newline="", encoding="utf-8-sig") as csv_file:
        reader = csv.DictReader(csv_file)
        for row in reader:
            try:
                values = [float(row[column].strip()) for column in FEATURE_COLUMNS]
                label = int(float(row[TARGET_COLUMN].strip()))
            except (AttributeError, TypeError, ValueError):
                continue
            if not np.isfinite(values).all() or label not in (0, 1):
                continue
            features.append(values)
            labels.append(label)

    if len(set(labels)) != 2 or len(labels) < 20:
        raise ValueError(
            f"Need at least 20 complete Framingham rows with both target classes; "
            f"found {len(labels)} rows and class counts {dict(Counter(labels))}."
        )
    return np.asarray(features, dtype=float), np.asarray(labels, dtype=int)


def train(dataset_root: Path, output_path: Path = MODEL_PATH) -> dict:
    features, labels = _load_dataset(dataset_root)
    train_features, test_features, train_labels, test_labels = train_test_split(
        features,
        labels,
        test_size=0.2,
        random_state=42,
        stratify=labels,
    )

    scaler = StandardScaler()
    train_features_scaled = scaler.fit_transform(train_features)
    test_features_scaled = scaler.transform(test_features)
    model = LogisticRegression(
        class_weight="balanced",
        max_iter=2000,
        random_state=42,
    )
    model.fit(train_features_scaled, train_labels)

    predictions = model.predict(test_features_scaled)
    positive_probabilities = model.predict_proba(test_features_scaled)[:, 1]
    metrics = {
        "accuracy": float(accuracy_score(test_labels, predictions)),
        "balanced_accuracy": float(balanced_accuracy_score(test_labels, predictions)),
        "roc_auc": float(roc_auc_score(test_labels, positive_probabilities)),
        "brier_score": float(brier_score_loss(test_labels, positive_probabilities)),
        "classification_report": classification_report(
            test_labels,
            predictions,
            output_dict=True,
            zero_division=0,
        ),
        "train_samples": int(len(train_labels)),
        "test_samples": int(len(test_labels)),
        "train_class_counts": dict(sorted(Counter(train_labels).items())),
        "test_class_counts": dict(sorted(Counter(test_labels).items())),
        "dataset": DATASET_REF,
        "clinical_validation": False,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "model": model,
            "scaler": scaler,
            "feature_columns": FEATURE_COLUMNS,
            "metrics": metrics,
        },
        output_path,
        compress=3,
    )
    print(f"Model saved to {output_path}")
    print(f"Held-out accuracy: {metrics['accuracy']:.4f}")
    print(f"Held-out balanced accuracy: {metrics['balanced_accuracy']:.4f}")
    print(f"Held-out ROC AUC: {metrics['roc_auc']:.4f}")
    print(f"Held-out Brier score: {metrics['brier_score']:.4f}")
    print(f"Training rows: {metrics['train_samples']}; test rows: {metrics['test_samples']}")
    print("This dataset evaluation is not clinical validation.")
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Train the Framingham 10-year coronary heart disease risk model."
    )
    parser.add_argument(
        "--dataset-root",
        type=Path,
        help="Directory containing the Framingham CSV; defaults to the KaggleHub dataset.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=MODEL_PATH,
        help=f"Model artifact destination (default: {MODEL_PATH}).",
    )
    args = parser.parse_args()
    train(_dataset_root(args.dataset_root), args.output)


if __name__ == "__main__":
    main()
