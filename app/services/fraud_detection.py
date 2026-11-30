from datetime import datetime, timedelta, timezone

from app.models.transaction import Transaction


def detect_fraud(db, user_id, amount):

    score = 0
    reasons = []

    # Rule 1: Large transaction
    if amount >= 50000:
        score += 50
        reasons.append("Very high transaction amount")

    elif amount >= 10000:
        score += 30
        reasons.append("High transaction amount")

    # Rule 2: Multiple recent transactions
    time_limit = datetime.now(timezone.utc) - timedelta(minutes=10)

    recent_count = db.query(Transaction).filter(
        Transaction.sender_id == user_id,
        Transaction.created_at >= time_limit
    ).count()

    if recent_count >= 5:
        score += 50
        reasons.append("Too many transactions in 10 minutes")

    elif recent_count >= 3:
        score += 30
        reasons.append("Frequent transactions detected")

    # Final decision
    if score >= 50:
        decision = "BLOCKED"
    elif score >= 30:
        decision = "REVIEW"
    else:
        decision = "APPROVED"

    return score, decision, reasons