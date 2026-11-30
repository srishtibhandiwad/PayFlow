from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func

from app.database import Base


class FraudLog(Base):
    __tablename__ = "fraud_logs"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    receiver_email = Column(String(150), nullable=False)

    amount = Column(Numeric(12, 2), nullable=False)

    risk_score = Column(Integer, nullable=False)

    decision = Column(String(20), nullable=False)

    reasons = Column(JSON, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )