from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.models.fraud_log import FraudLog
from app.models.notification import Notification
from app.models.transaction_pin import TransactionPin

from app.schemas.transaction import PaymentRequest, TransactionResponse

from app.services.fraud_detection import detect_fraud
from app.services.ml_fraud import predict_fraud
from app.services.pin_security import verify_pin


router = APIRouter(
    prefix="/transactions",
    tags=["Transactions"]
)


# SEND MONEY
@router.post("/send", response_model=TransactionResponse)
def send_money(
    data: PaymentRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    # STEP 1: CHECK TRANSACTION PIN

    pin_record = db.query(TransactionPin).filter(
        TransactionPin.user_id == user.id
    ).first()

    if not pin_record:
        raise HTTPException(
            status_code=400,
            detail="Please set your transaction PIN first."
        )

    # Check whether PIN is locked

    if pin_record.locked_until:

        if datetime.utcnow() < pin_record.locked_until:
            raise HTTPException(
                status_code=423,
                detail="Transaction PIN is locked. Try again later."
            )

        # Lock period expired
        pin_record.failed_attempts = 0
        pin_record.locked_until = None
        db.commit()

    # Verify entered PIN

    if not verify_pin(data.pin, pin_record.pin_hash):

        pin_record.failed_attempts += 1

        if pin_record.failed_attempts >= 5:
            pin_record.locked_until = (
                datetime.utcnow() + timedelta(minutes=15)
            )

            db.commit()

            raise HTTPException(
                status_code=423,
                detail="Too many incorrect attempts. PIN locked for 15 minutes."
            )

        db.commit()

        raise HTTPException(
            status_code=400,
            detail="Incorrect transaction PIN."
        )

    # Reset failed attempts after successful verification

    pin_record.failed_attempts = 0
    pin_record.locked_until = None
    db.commit()

    # STEP 2: FIND RECEIVER

    receiver = db.query(User).filter(
        User.email == data.receiver_email
    ).first()

    if not receiver:
        raise HTTPException(
            status_code=404,
            detail="Receiver not found"
        )

    if receiver.id == user.id:
        raise HTTPException(
            status_code=400,
            detail="Cannot send money to yourself"
        )

    try:

        # STEP 3: RULE-BASED FRAUD DETECTION

        score, decision, reasons = detect_fraud(
            db,
            user.id,
            data.amount
        )

        if decision in ["BLOCKED", "REVIEW"]:

            fraud_log = FraudLog(
                user_id=user.id,
                receiver_email=receiver.email,
                amount=data.amount,
                risk_score=score,
                decision=decision,
                reasons=reasons
            )

            notification = Notification(
                user_id=user.id,
                title=(
                    "Suspicious Payment Blocked"
                    if decision == "BLOCKED"
                    else "Payment Requires Review"
                ),
                message=(
                    f"Your payment of ₹{data.amount} to "
                    f"{receiver.email} was blocked due to "
                    f"suspicious activity."
                    if decision == "BLOCKED"
                    else
                    f"Your payment of ₹{data.amount} to "
                    f"{receiver.email} requires a security review."
                ),
                notification_type=(
                    "FRAUD_BLOCKED"
                    if decision == "BLOCKED"
                    else "FRAUD_REVIEW"
                )
            )

            db.add(fraud_log)
            db.add(notification)
            db.commit()

            raise HTTPException(
                status_code=403,
                detail={
                    "message": "Transaction blocked by rule-based fraud detection",
                    "risk_score": score,
                    "reasons": reasons
                }
            )

        # STEP 4: GET ML FEATURES

        transaction_count = db.query(Transaction).filter(
            Transaction.sender_id == user.id
        ).count()

        current_hour = datetime.now(timezone.utc).hour

        account_age_days = (
            datetime.now(timezone.utc) - user.created_at
        ).days if user.created_at else 0

        # STEP 5: ML FRAUD DETECTION

        ml_result = predict_fraud(
            amount=data.amount,
            transaction_count=transaction_count,
            hour=current_hour,
            account_age_days=account_age_days
        )

        print("ML Fraud Result:", ml_result)

        # STEP 6: BLOCK ML-PREDICTED FRAUD

        if ml_result["prediction"] == "FRAUD":

            ml_score = int(
                ml_result["fraud_probability"] * 100
            )

            fraud_log = FraudLog(
                user_id=user.id,
                receiver_email=receiver.email,
                amount=data.amount,
                risk_score=max(score, ml_score),
                decision="BLOCKED",
                reasons=[
                    "ML model detected suspicious transaction"
                ]
            )

            notification = Notification(
                user_id=user.id,
                title="Suspicious Payment Blocked",
                message=(
                    f"Your payment of ₹{data.amount} to "
                    f"{receiver.email} was blocked by our "
                    f"ML fraud detection system."
                ),
                notification_type="FRAUD_BLOCKED"
            )

            db.add(fraud_log)
            db.add(notification)
            db.commit()

            raise HTTPException(
                status_code=403,
                detail={
                    "message": "Transaction blocked by ML fraud detection",
                    "fraud_probability": ml_result["fraud_probability"]
                }
            )

        # STEP 7: LOCK WALLETS

        wallet_ids = sorted([user.id, receiver.id])

        wallets = (
            db.query(Wallet)
            .filter(Wallet.user_id.in_(wallet_ids))
            .order_by(Wallet.user_id)
            .with_for_update()
            .all()
        )

        wallet_map = {
            wallet.user_id: wallet
            for wallet in wallets
        }

        sender_wallet = wallet_map.get(user.id)
        receiver_wallet = wallet_map.get(receiver.id)

        if not sender_wallet or not receiver_wallet:
            raise HTTPException(
                status_code=404,
                detail="Wallet not found"
            )

        # STEP 8: CHECK BALANCE

        if sender_wallet.balance < data.amount:
            raise HTTPException(
                status_code=400,
                detail="Insufficient balance"
            )

        # STEP 9: TRANSFER MONEY

        sender_wallet.balance -= data.amount
        receiver_wallet.balance += data.amount

        # STEP 10: CREATE TRANSACTION WITH CATEGORY

        transaction = Transaction(
            sender_id=user.id,
            receiver_id=receiver.id,
            amount=data.amount,
            category=data.category,
            status="SUCCESS"
        )

        # STEP 11: SAVE FRAUD LOG

        fraud_log = FraudLog(
            user_id=user.id,
            receiver_email=receiver.email,
            amount=data.amount,
            risk_score=score,
            decision="APPROVED",
            reasons=[
                "Rule-based checks passed",
                "ML prediction: NORMAL"
            ]
        )

        # STEP 12: SENDER NOTIFICATION

        sender_notification = Notification(
            user_id=user.id,
            title="Payment Successful",
            message=(
                f"You successfully sent ₹{data.amount} "
                f"to {receiver.email}."
            ),
            notification_type="PAYMENT_SUCCESS"
        )

        # STEP 13: RECEIVER NOTIFICATION

        receiver_notification = Notification(
            user_id=receiver.id,
            title="Money Received",
            message=(
                f"You received ₹{data.amount} "
                f"from {user.email}."
            ),
            notification_type="PAYMENT_RECEIVED"
        )

        # STEP 14: SAVE EVERYTHING

        db.add(transaction)
        db.add(fraud_log)
        db.add(sender_notification)
        db.add(receiver_notification)

        db.commit()

        db.refresh(transaction)

        return transaction

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise


# TRANSACTION HISTORY

@router.get(
    "/history",
    response_model=list[TransactionResponse]
)
def transaction_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    return (
        db.query(Transaction)
        .filter(
            or_(
                Transaction.sender_id == user.id,
                Transaction.receiver_id == user.id
            )
        )
        .order_by(Transaction.created_at.desc())
        .all()
    )