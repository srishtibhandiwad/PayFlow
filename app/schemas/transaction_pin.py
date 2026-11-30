from pydantic import BaseModel, Field


class PinCreate(BaseModel):
    pin: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )


class PinVerify(BaseModel):
    pin: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )


class PinChange(BaseModel):
    current_pin: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )

    new_pin: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )