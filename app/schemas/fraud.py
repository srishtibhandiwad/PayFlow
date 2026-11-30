from decimal import Decimal
from datetime import datetime
from pydantic import BaseModel


class FraudResponse(BaseModel):
    id: int
    user_id: int
    receiver_email: str
    amount: Decimal
    risk_score: int
    decision: str
    reasons: list
    created_at: datetime

    model_config = {"from_attributes": True}