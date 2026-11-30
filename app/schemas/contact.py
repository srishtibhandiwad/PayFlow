from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class ContactCreate(BaseModel):
    contact_name: str = Field(min_length=2, max_length=100)
    contact_email: EmailStr


class ContactResponse(BaseModel):
    id: int
    contact_name: str
    contact_email: str
    created_at: datetime

    class Config:
        from_attributes = True