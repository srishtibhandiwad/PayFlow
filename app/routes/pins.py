from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.transaction_pin import TransactionPin
from app.schemas.transaction_pin import PinCreate, PinChange
from app.services.pin_security import hash_pin, verify_pin

router = APIRouter(prefix="/pins", tags=["Transaction PIN"])


def check_lock(pin_record):
    if pin_record.locked_until:
        if datetime.utcnow() < pin_record.locked_until:
            raise HTTPException(
                status_code=423,
                detail="PIN is temporarily locked. Try again later."
            )

        pin_record.failed_attempts = 0
        pin_record.locked_until = None


@router.get("/status")
def pin_status(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    record = db.query(TransactionPin).filter(
        TransactionPin.user_id == user.id
    ).first()

    if not record:
        return {"pin_set": False, "locked": False}

    locked = (
        record.locked_until is not None
        and datetime.utcnow() < record.locked_until
    )

    return {
        "pin_set": True,
        "locked": locked
    }


@router.post("/setup")
def setup_pin(
    data: PinCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    existing = db.query(TransactionPin).filter(
        TransactionPin.user_id == user.id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Transaction PIN is already set."
        )

    record = TransactionPin(
        user_id=user.id,
        pin_hash=hash_pin(data.pin),
        failed_attempts=0
    )

    db.add(record)
    db.commit()

    return {"message": "Transaction PIN created successfully."}


@router.post("/change")
def change_pin(
    data: PinChange,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    record = db.query(TransactionPin).filter(
        TransactionPin.user_id == user.id
    ).first()

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Please set your transaction PIN first."
        )

    check_lock(record)

    if not verify_pin(data.current_pin, record.pin_hash):
        record.failed_attempts += 1

        if record.failed_attempts >= 5:
            record.locked_until = datetime.utcnow() + timedelta(minutes=15)

        db.commit()

        if record.locked_until:
            raise HTTPException(
                status_code=423,
                detail="Too many incorrect attempts. PIN locked for 15 minutes."
            )

        raise HTTPException(
            status_code=400,
            detail="Current PIN is incorrect."
        )

    record.pin_hash = hash_pin(data.new_pin)
    record.failed_attempts = 0
    record.locked_until = None

    db.commit()

    return {"message": "Transaction PIN changed successfully."}