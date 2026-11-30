from pydantic import BaseModel, Field, EmailStr
from datetime import datetime
from typing import Literal


class RecurringPaymentCreate(BaseModel):
    receiver_email: EmailStr
    amount: float = Field(gt=0)
    frequency: Literal["DAILY", "WEEKLY", "MONTHLY"]
    description: str | None = None
    next_payment_date: datetime
    pin: str = Field(min_length=4, max_length=6)


class RecurringPaymentResponse(BaseModel):
    id: int
    receiver_id: int
    amount: float
    frequency: str
    description: str | None
    next_payment_date: datetime
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
class RecurringPaymentProcess(BaseModel):
    pin: str = Field(min_length=4, max_length=6)