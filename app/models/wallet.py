from sqlalchemy import Column, Integer, Numeric, ForeignKey, CheckConstraint
from app.database import Base

class Wallet(Base):
    __tablename__ = "wallets"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        unique=True,
        nullable=False
    )

    balance = Column(Numeric(12, 2), default=0, nullable=False)

    __table_args__ = (
        CheckConstraint("balance >= 0", name="non_negative_balance"),
    )