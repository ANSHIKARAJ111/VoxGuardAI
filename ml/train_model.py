
import json
import pandas as pd
import matplotlib.pyplot as plt
import joblib

from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay
)

BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset" / "training_data.csv"
MODEL_DIR = BASE_DIR / "models"
REPORT_DIR = BASE_DIR / "reports"

MODEL_DIR.mkdir(exist_ok=True)
REPORT_DIR.mkdir(exist_ok=True)

print("Loading VoxGuard AI dataset...")

data = pd.read_csv(DATASET_PATH)

data = data.dropna(subset=["text", "label"])
data["text"] = data["text"].astype(str).str.strip()
data["label"] = data["label"].astype(str).str.strip()

if data["label"].nunique() < 2:
    raise ValueError("At least two categories are required.")

if data["text"].duplicated().any():
    raise ValueError("Duplicate text samples found.")

X = data["text"]
y = data["label"]

print("Total samples:", len(data))
print("Categories:", sorted(y.unique()))

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.25,
    random_state=42,
    stratify=y
)

print("\nTraining samples:", len(X_train))
print("Testing samples:", len(X_test))

model = Pipeline([
    (
        "tfidf",
        TfidfVectorizer(
            lowercase=True,
            ngram_range=(1, 2),
            max_features=10000,
            sublinear_tf=True
        )
    ),
    (
        "classifier",
        LogisticRegression(
            max_iter=2000,
            class_weight="balanced",
            random_state=42
        )
    )
])

print("\nTraining ML classifier...")

model.fit(X_train, y_train)

predictions = model.predict(X_test)

accuracy = accuracy_score(y_test, predictions)

report = classification_report(
    y_test,
    predictions,
    output_dict=True,
    zero_division=0
)

print("\n========== MODEL EVALUATION ==========")
print("Accuracy:", round(accuracy * 100, 2), "%")

print("\nClassification Report:")
print(
    classification_report(
        y_test,
        predictions,
        zero_division=0
    )
)

labels = sorted(y.unique())

cm = confusion_matrix(
    y_test,
    predictions,
    labels=labels
)

display = ConfusionMatrixDisplay(
    confusion_matrix=cm,
    display_labels=labels
)

fig, ax = plt.subplots(figsize=(11, 8))
display.plot(ax=ax, xticks_rotation=45, cmap="Blues")
plt.title("VoxGuard AI - ML Confusion Matrix")
plt.tight_layout()
plt.savefig(REPORT_DIR / "confusion_matrix.png", dpi=150)
plt.close()

joblib.dump(
    model,
    MODEL_DIR / "voxguard_text_classifier.joblib"
)

with open(
    REPORT_DIR / "evaluation_report.json",
    "w",
    encoding="utf-8"
) as file:
    json.dump(
        {
            "model": "TF-IDF + Logistic Regression",
            "dataset_samples": len(data),
            "training_samples": len(X_train),
            "testing_samples": len(X_test),
            "accuracy": accuracy,
            "classification_report": report,
            "categories": labels
        },
        file,
        indent=4
    )

print("\nModel saved successfully!")
print("Location:", MODEL_DIR / "voxguard_text_classifier.joblib")
print("Confusion matrix:", REPORT_DIR / "confusion_matrix.png")
print("Evaluation report:", REPORT_DIR / "evaluation_report.json")
