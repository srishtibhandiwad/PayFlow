from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.models.wallet import Wallet
from app.models.user import User
from app.schemas.wallet import AddFunds, WalletResponse
from app.dependencies import get_db, get_current_user

router = APIRouter(prefix="/wallet", tags=["Wallet"])


@router.get("/balance", response_model=WalletResponse)
def get_balance(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    wallet = db.query(Wallet).filter(
        Wallet.user_id == user.id
    ).first()

    if not wallet:
        raise HTTPException(
            status_code=404,
            detail="Wallet not found"
        )

    return wallet


@router.post("/add-funds", response_model=WalletResponse)
def add_funds(
    data: AddFunds,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    try:
        wallet = (
            db.query(Wallet)
            .filter(Wallet.user_id == user.id)
            .with_for_update()
            .first()
        )

        if not wallet:
            raise HTTPException(
                status_code=404,
                detail="Wallet not found"
            )

        wallet.balance += data.amount

        db.commit()
        db.refresh(wallet)

        return wallet

    except Exception:
        db.rollback()
        raise