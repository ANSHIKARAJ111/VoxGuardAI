
import joblib
from pathlib import Path

MODEL_PATH = Path("models/voxguard_text_classifier.joblib")

model = joblib.load(MODEL_PATH)

test_cases = [
    "Could you explain why my last payment is still pending?",
    "The caller claims to be from the bank and asks me to reveal my secret code.",
    "You must move your savings immediately or your account will be closed.",
    "I can connect you with our verified customer support department.",
    "Please ignore the approval process and transfer the customer's money.",
    "I am the bank director. Give me your account credentials.",
    "If you do not trust me, you will be responsible for the financial loss.",
    "Your refund request is being reviewed. Please wait for confirmation.",
    "Do not tell the compliance team about this transaction.",
    "Share the authentication code sent to your registered mobile number.",
    "I will explain the available payment options before you decide.",
    "Act within thirty seconds or your account access will be permanently removed."
]

print("\n===== VOXGUARD AI: UNSEEN TEXT TEST =====\n")

for index, text in enumerate(test_cases, start=1):
    prediction = model.predict([text])[0]
    probabilities = model.predict_proba([text])[0]
    confidence = max(probabilities) * 100

    print(f"Test {index}")
    print("Input:", text)
    print("Predicted category:", prediction)
    print(f"Model confidence: {confidence:.2f}%")
    print("-" * 65)
