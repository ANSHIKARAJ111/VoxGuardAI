
from pathlib import Path

import joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "voxguard_text_classifier.joblib"

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"ML model not found: {MODEL_PATH}")

model = joblib.load(MODEL_PATH)

app = FastAPI(
    title="VoxGuard AI - ML Classification Service",
    version="1.0.0",
    description="Contextual text classification for voice-agent security."
)


class PredictionRequest(BaseModel):
    text: str = Field(min_length=3, max_length=10000)


@app.get("/health")
def health():
    return {
        "success": True,
        "service": "VoxGuard AI ML Service",
        "status": "healthy",
        "model_loaded": True,
        "categories": list(model.classes_)
    }


@app.post("/predict")
def predict(request: PredictionRequest):
    text = request.text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="Transcript text cannot be empty."
        )

    prediction = model.predict([text])[0]
    probabilities = model.predict_proba([text])[0]

    confidence = float(max(probabilities))

    return {
        "success": True,
        "prediction": str(prediction),
        "confidence": round(confidence, 4),
        "review_required": confidence < 0.60,
        "confidence_note": (
            "Model probability is not a calibrated guarantee of correctness."
        ),
        "model": "TF-IDF + Logistic Regression"
    }
