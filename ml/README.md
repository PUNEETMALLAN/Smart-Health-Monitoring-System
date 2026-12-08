# Model training

The health prediction endpoint uses the Framingham Heart Study dataset to estimate the dataset's
10-year coronary heart disease outcome (`TenYearCHD`). Train its model from the repository root:

```sh
backend/.venv/bin/python -m pip install -r backend/requirements.txt -r ml/requirements.txt
backend/.venv/bin/python -m ml.train_model
```

KaggleHub downloads `aasheesh200/framingham-heart-study-dataset` if it is not already cached.
To use a local copy instead:

```sh
backend/.venv/bin/python -m ml.train_model --dataset-root /path/to/framingham-dataset
```

The dataset root must contain one CSV with the Framingham feature columns and `TenYearCHD`.
Rows missing any model input or target are excluded. Training reports metrics on a held-out,
stratified test split and writes the generated artifact to
`ml/artifacts/framingham_heart_model.joblib`; this artifact is ignored by Git. The `/predict`
endpoint returns a model-estimated score, not a calibrated personal probability or diagnosis.
The Framingham dataset and held-out metrics do not establish clinical validity.

# Skin image screening prototype

This experimental module extracts HOG texture and RGB color-histogram features from skin images
and trains a balanced linear SVM on the `pacificrm/skindiseasedataset` Kaggle dataset. It uses
the dataset's existing `train/` and `test/` class-folder splits and reports held-out metrics.

## Train

From the repository root, install the backend and training dependencies, then run:

```sh
backend/.venv/bin/python -m pip install -r backend/requirements.txt -r ml/requirements.txt
backend/.venv/bin/python -m ml.train_skin_model
```

KaggleHub downloads the dataset if it is not already cached. To use a local copy instead:

```sh
backend/.venv/bin/python -m ml.train_skin_model --dataset-root /path/to/SkinDisease
```

The dataset root must contain `train/` and `test/` folders, each with one folder per class.
Training writes the model and held-out evaluation metrics to
`ml/artifacts/skin_image_classifier.joblib`; this generated artifact is ignored by Git.

## API

The application endpoint `POST /screen-skin-image` sends a validated JPG, PNG, or WebP image to
Groq's vision model for a plain-language educational analysis. Set `GROQ_API_KEY` in the backend
environment. This API flow does not require the locally trained SVM artifact described above.
Uploaded images are not stored by this app, but are sent to Groq for processing; review Groq's
current service policies before uploading sensitive images.

This is a research/demo prototype, not a diagnostic or clinically validated system. Dataset
held-out metrics do not establish clinical performance, and model scores are not probabilities.

## FracAtlas musculoskeletal X-ray screening

The `mahmudulhasantasin/fracatlas-original-dataset` Kaggle dataset contains bone
musculoskeletal radiographs with `Fractured` and `Non_fractured` labels and official
train/validation/test CSV splits. It is not a dental X-ray dataset. To train the separate
experimental fracture classifier:

```sh
backend/.venv/bin/python -m ml.train_fracture_model
```

To use a local dataset copy:

```sh
backend/.venv/bin/python -m ml.train_fracture_model --dataset-root /path/to/FracAtlas
```

The root must contain `images/Fractured`, `images/Non_fractured`, and
`Utilities/Fracture Split/{train,valid,test}.csv`. The model is saved to
`ml/artifacts/fracatlas_classifier.joblib`. It uses the official train split and reports results
on the separate test split; the validation split is kept separate. The provided split CSVs list
fracture-positive images only, so non-fracture controls are deterministically assigned to the
same proportions with random seed 42. Unreadable source images are reported and excluded from
training/evaluation.

The application image-screening page offers separate skin-photo and musculoskeletal bone-X-ray
flows powered by Groq's vision model. The endpoint `POST /screen-bone-xray` accepts a JPG, PNG, or
WebP image as multipart form field `file`. The separately trained FracAtlas classifier above is
an experimental dataset exercise and is not currently used by these API endpoints. FracAtlas is
not a dental radiograph dataset. Groq's output is AI-generated educational information, not a
diagnosis, and must not be used to rule out a fracture or replace professional image review.
