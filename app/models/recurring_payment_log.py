from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    DateTime,
    UniqueConstraint
)
from datetime import datetime

from app.database import Base


class RecurringPaymentLog(Base):
    __tablename__ = "recurring_payment_logs"

    id = Column(Integer, primary_key=True, index=True)

    recurring_payment_id = Column(Integer, nullable=True, index=True)

    user_id = Column(Integer, nullable=False)
    receiver_id = Column(Integer, nullable=False)

    amount = Column(Numeric(12, 2), nullable=False)

    scheduled_for = Column(DateTime, nullable=False)
    processed_at = Column(DateTime, nullable=True)

    status = Column(String(20), nullable=False, default="PENDING")

    failure_reason = Column(String(255), nullable=True)

    transaction_id = Column(String(100), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint(
            "recurring_payment_id",
            "scheduled_for",
            name="unique_recurring_payment_execution"
        ),
    )