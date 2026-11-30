import uuid

from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey
from sqlalchemy.sql import func

from app.database import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)

    transaction_id = Column(
        String(36),
        unique=True,
        default=lambda: str(uuid.uuid4()),
        nullable=False
    )

    sender_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    receiver_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    amount = Column(Numeric(12, 2), nullable=False)

    category = Column(
        String(30),
        nullable=False,
        default="Other",
        server_default="Other"
    )

    status = Column(String(20), default="SUCCESS")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )