from app.services.ml_fraud import predict_fraud

result = predict_fraud(
    amount=80000,
    transaction_count=10,
    hour=2,
    account_age_days=2
)

print(result)