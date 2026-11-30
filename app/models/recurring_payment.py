from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    ForeignKey,
    DateTime,
    Boolean,
    CheckConstraint
)

from datetime import datetime

from app.database import Base


class RecurringPayment(Base):
    __tablename__ = "recurring_payments"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    receiver_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    amount = Column(
        Numeric(12, 2),
        nullable=False
    )

    frequency = Column(
        String(20),
        nullable=False
    )

    description = Column(
        String(100),
        nullable=True
    )

    next_payment_date = Column(
        DateTime,
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    __table_args__ = (
        CheckConstraint(
            "amount > 0",
            name="positive_recurring_amount"
        ),

        CheckConstraint(
            "frequency IN ('DAILY', 'WEEKLY', 'MONTHLY')",
            name="valid_payment_frequency"
        )
    )