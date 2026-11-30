from decimal import Decimal
from pydantic import BaseModel, Field

class AddFunds(BaseModel):
    amount: Decimal = Field(
        gt=0,
        le=100000,
        max_digits=12,
        decimal_places=2
    )

class WalletResponse(BaseModel):
    id: int
    user_id: int
    balance: Decimal

    model_config = {"from_attributes": True}