from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, extract

from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.transaction import Transaction
from app.models.fraud_log import FraudLog

router = APIRouter(
    prefix="/analytics",
    tags=["Analytics Dashboard"]
)


# 1. ANALYTICS SUMMARY
@router.get("/summary")
def analytics_summary(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    # Total transactions
    total_transactions = db.query(Transaction).filter(
        or_(
            Transaction.sender_id == user.id,
            Transaction.receiver_id == user.id
        )
    ).count()

    # Total money sent
    total_sent = db.query(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.sender_id == user.id
    ).scalar()

    # Total money received
    total_received = db.query(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.receiver_id == user.id
    ).scalar()

    # Fraud alerts
    fraud_alerts = db.query(FraudLog).filter(
        FraudLog.user_id == user.id,
        FraudLog.decision.in_(["BLOCKED", "REVIEW"])
    ).count()

    # Blocked transactions
    blocked_transactions = db.query(FraudLog).filter(
        FraudLog.user_id == user.id,
        FraudLog.decision == "BLOCKED"
    ).count()

    return {
        "total_transactions": total_transactions,
        "total_sent": float(total_sent),
        "total_received": float(total_received),
        "fraud_alerts": fraud_alerts,
        "blocked_transactions": blocked_transactions
    }


# 2. CATEGORY-WISE SPENDING
@router.get("/category-spending")
def category_spending(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    results = db.query(
        Transaction.category,
        func.sum(Transaction.amount).label("total")
    ).filter(
        Transaction.sender_id == user.id,
        Transaction.status == "SUCCESS"
    ).group_by(
        Transaction.category
    ).all()

    spending = [
        {
            "category": category or "Other",
            "amount": float(total)
        }
        for category, total in results
    ]

    return {
        "category_spending": spending
    }


# 3. MONTHLY SPENDING
@router.get("/monthly-spending")
def monthly_spending(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    results = db.query(
        extract("year", Transaction.created_at).label("year"),
        extract("month", Transaction.created_at).label("month"),
        func.sum(Transaction.amount).label("total")
    ).filter(
        Transaction.sender_id == user.id,
        Transaction.status == "SUCCESS"
    ).group_by(
        extract("year", Transaction.created_at),
        extract("month", Transaction.created_at)
    ).order_by(
        extract("year", Transaction.created_at),
        extract("month", Transaction.created_at)
    ).all()

    monthly_data = [
        {
            "year": int(year),
            "month": int(month),
            "amount": float(total)
        }
        for year, month, total in results
    ]

    return {
        "monthly_spending": monthly_data
    }