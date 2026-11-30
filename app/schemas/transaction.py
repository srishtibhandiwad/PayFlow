from decimal import Decimal
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


class PaymentRequest(BaseModel):
    receiver_email: EmailStr

    amount: Decimal = Field(
        gt=0,
        le=100000,
        max_digits=12,
        decimal_places=2
    )

    category: str = Field(
        default="Other",
        pattern="^(Food|Shopping|Bills|Travel|Entertainment|Other)$"
    )

    pin: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )


class TransactionResponse(BaseModel):
    transaction_id: str
    sender_id: int
    receiver_id: int
    amount: Decimal
    category: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}