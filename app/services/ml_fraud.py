from pathlib import Path
import joblib
import pandas as pd

# Locate the trained model
BASE_DIR = Path(__file__).resolve().parents[2]
MODEL_PATH = BASE_DIR / "ml" / "fraud_model.pkl"

# Load the trained model
model = joblib.load(MODEL_PATH)


def predict_fraud(amount, transaction_count, hour, account_age_days):

    # Prepare transaction features
    data = pd.DataFrame([{
        "amount": float(amount),
        "transaction_count": int(transaction_count),
        "hour": int(hour),
        "account_age_days": int(account_age_days)
    }])

    # Calculate fraud probability
    probability = float(model.predict_proba(data)[0][1])

    # Set conservative provisional threshold
    threshold = 0.80

    # Make prediction
    prediction = "FRAUD" if probability >= threshold else "NORMAL"

    return {
        "prediction": prediction,
        "fraud_probability": round(probability, 4)
    }