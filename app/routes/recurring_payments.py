from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from datetime import datetime, timedelta, timezone
import calendar

from app.dependencies import get_db, get_current_user

from app.models.user import User
from app.models.recurring_payment import RecurringPayment
from app.models.transaction_pin import TransactionPin
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.models.fraud_log import FraudLog
from app.models.notification import Notification
from app.models.recurring_payment_log import RecurringPaymentLog

from app.schemas.recurring_payment import (
    RecurringPaymentCreate,
    RecurringPaymentResponse,
    RecurringPaymentProcess
)

from app.services.pin_security import verify_pin
from app.services.fraud_detection import detect_fraud
from app.services.ml_fraud import predict_fraud


router = APIRouter(
    prefix="/recurring-payments",
    tags=["Recurring Payments"]
)


# HELPER: CALCULATE NEXT PAYMENT DATE

def calculate_next_date(current_date, frequency):

    if frequency == "DAILY":
        return current_date + timedelta(days=1)

    elif frequency == "WEEKLY":
        return current_date + timedelta(weeks=1)

    elif frequency == "MONTHLY":

        month = current_date.month
        year = current_date.year

        if month == 12:
            month = 1
            year += 1
        else:
            month += 1

        last_day = calendar.monthrange(year, month)[1]

        day = min(current_date.day, last_day)

        return current_date.replace(
            year=year,
            month=month,
            day=day
        )

    return current_date


# HELPER: VERIFY TRANSACTION PIN

def verify_transaction_pin(db, user_id, pin):

    pin_record = db.query(TransactionPin).filter(
        TransactionPin.user_id == user_id
    ).first()

    if not pin_record:
        raise HTTPException(
            status_code=400,
            detail="Please set your transaction PIN first."
        )

    now = datetime.utcnow()

    if pin_record.locked_until:

        if now < pin_record.locked_until:
            raise HTTPException(
                status_code=423,
                detail="Transaction PIN is locked. Try again later."
            )

        pin_record.failed_attempts = 0
        pin_record.locked_until = None

    if not verify_pin(pin, pin_record.pin_hash):

        pin_record.failed_attempts += 1

        if pin_record.failed_attempts >= 5:

            pin_record.locked_until = (
                now + timedelta(minutes=15)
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

    pin_record.failed_attempts = 0
    pin_record.locked_until = None

    db.commit()


# CREATE RECURRING PAYMENT

@router.post("/", response_model=RecurringPaymentResponse)
def create_recurring_payment(
    data: RecurringPaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    verify_transaction_pin(
        db,
        current_user.id,
        data.pin
    )

    email = str(data.receiver_email).lower().strip()

    receiver = db.query(User).filter(
        User.email == email
    ).first()

    if not receiver:
        raise HTTPException(
            status_code=404,
            detail="PayFlow user not found"
        )

    if receiver.id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot create a recurring payment to yourself"
        )

    payment_date = data.next_payment_date.replace(tzinfo=None)

    if payment_date <= datetime.utcnow():
        raise HTTPException(
            status_code=400,
            detail="Next payment date must be in the future"
        )

    payment = RecurringPayment(
        user_id=current_user.id,
        receiver_id=receiver.id,
        amount=data.amount,
        frequency=data.frequency,
        description=data.description,
        next_payment_date=payment_date,
        is_active=True
    )

    db.add(payment)
    db.commit()
    db.refresh(payment)

    return payment


# GET ALL RECURRING PAYMENTS

@router.get("/", response_model=list[RecurringPaymentResponse])
def get_recurring_payments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return db.query(RecurringPayment).filter(
        RecurringPayment.user_id == current_user.id
    ).order_by(
        RecurringPayment.created_at.desc()
    ).all()


# PAUSE RECURRING PAYMENT

@router.patch("/{payment_id}/pause")
def pause_recurring_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    payment = db.query(RecurringPayment).filter(
        RecurringPayment.id == payment_id,
        RecurringPayment.user_id == current_user.id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Recurring payment not found"
        )

    payment.is_active = False

    db.commit()

    return {
        "message": "Recurring payment paused successfully"
    }


# RESUME RECURRING PAYMENT

@router.patch("/{payment_id}/resume")
def resume_recurring_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    payment = db.query(RecurringPayment).filter(
        RecurringPayment.id == payment_id,
        RecurringPayment.user_id == current_user.id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Recurring payment not found"
        )

    payment.is_active = True

    db.commit()

    return {
        "message": "Recurring payment resumed successfully"
    }


# PROCESS A DUE RECURRING PAYMENT

@router.post("/{payment_id}/process")
def process_recurring_payment(
    payment_id: int,
    data: RecurringPaymentProcess,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # STEP 1: FIND PAYMENT

    payment = db.query(RecurringPayment).filter(
        RecurringPayment.id == payment_id,
        RecurringPayment.user_id == current_user.id
    ).with_for_update().first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Recurring payment not found"
        )

    if not payment.is_active:
        raise HTTPException(
            status_code=400,
            detail="This recurring payment is paused."
        )

    scheduled_date = payment.next_payment_date.replace(
        tzinfo=None
    )

    now = datetime.utcnow()

    if scheduled_date > now:
        raise HTTPException(
            status_code=400,
            detail="This recurring payment is not due yet."
        )

    # STEP 2: VERIFY PIN

    verify_transaction_pin(
        db,
        current_user.id,
        data.pin
    )

    # STEP 3: FIND RECEIVER

    receiver = db.query(User).filter(
        User.id == payment.receiver_id
    ).first()

    if not receiver:

        status = "FAILED"
        reason = "Receiver account not found"

    else:

        # STEP 4: RULE-BASED FRAUD DETECTION

        score, decision, reasons = detect_fraud(
            db,
            current_user.id,
            payment.amount
        )

        if decision in ["BLOCKED", "REVIEW"]:

            status = "BLOCKED"

            reason = (
                "Rule-based fraud detection: "
                + ", ".join(reasons)
            )

            db.add(
                FraudLog(
                    user_id=current_user.id,
                    receiver_email=receiver.email,
                    amount=payment.amount,
                    risk_score=score,
                    decision=decision,
                    reasons=reasons
                )
            )

        else:

            # STEP 5: ML FRAUD DETECTION

            transaction_count = db.query(Transaction).filter(
                Transaction.sender_id == current_user.id
            ).count()

            current_hour = datetime.now(timezone.utc).hour

            account_age_days = (
                datetime.now(timezone.utc) - current_user.created_at
            ).days if current_user.created_at else 0

            ml_result = predict_fraud(
                amount=float(payment.amount),
                transaction_count=transaction_count,
                hour=current_hour,
                account_age_days=account_age_days
            )

            if ml_result["prediction"] == "FRAUD":

                status = "BLOCKED"
                reason = "ML fraud detection identified suspicious activity"

                db.add(
                    FraudLog(
                        user_id=current_user.id,
                        receiver_email=receiver.email,
                        amount=payment.amount,
                        risk_score=int(
                            ml_result["fraud_probability"] * 100
                        ),
                        decision="BLOCKED",
                        reasons=[reason]
                    )
                )

            else:

                # STEP 6: CHECK WALLETS

                wallet_ids = sorted([
                    current_user.id,
                    receiver.id
                ])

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

                sender_wallet = wallet_map.get(current_user.id)
                receiver_wallet = wallet_map.get(receiver.id)

                if not sender_wallet or not receiver_wallet:

                    status = "FAILED"
                    reason = "Sender or receiver wallet not found"

                elif sender_wallet.balance < payment.amount:

                    status = "FAILED"
                    reason = "Insufficient wallet balance"

                else:

                    # STEP 7: TRANSFER FUNDS

                    sender_wallet.balance -= payment.amount
                    receiver_wallet.balance += payment.amount

                    transaction = Transaction(
                        sender_id=current_user.id,
                        receiver_id=receiver.id,
                        amount=payment.amount,
                        category="Recurring",
                        status="SUCCESS"
                    )

                    db.add(transaction)
                    db.flush()

                    db.add(
                        FraudLog(
                            user_id=current_user.id,
                            receiver_email=receiver.email,
                            amount=payment.amount,
                            risk_score=score,
                            decision="APPROVED",
                            reasons=[
                                "Rule-based checks passed",
                                "ML prediction: NORMAL"
                            ]
                        )
                    )

                    db.add(
                        Notification(
                            user_id=current_user.id,
                            title="Recurring Payment Successful",
                            message=(
                                f"Your recurring payment of "
                                f"₹{payment.amount} to "
                                f"{receiver.email} was successful."
                            ),
                            notification_type="PAYMENT_SUCCESS"
                        )
                    )

                    db.add(
                        Notification(
                            user_id=receiver.id,
                            title="Money Received",
                            message=(
                                f"You received ₹{payment.amount} "
                                f"from {current_user.email}."
                            ),
                            notification_type="PAYMENT_RECEIVED"
                        )
                    )

                    status = "SUCCESS"
                    reason = None

    # STEP 8: RECORD PAYMENT HISTORY

    log = RecurringPaymentLog(
        recurring_payment_id=payment.id,
        user_id=current_user.id,
        receiver_id=payment.receiver_id,
        amount=payment.amount,
        scheduled_for=scheduled_date,
        processed_at=datetime.utcnow(),
        status=status,
        failure_reason=reason,
        transaction_id=(
            transaction.transaction_id
            if status == "SUCCESS"
            else None
        )
    )

    db.add(log)

    # STEP 9: UPDATE NEXT PAYMENT DATE

    payment.next_payment_date = calculate_next_date(
        scheduled_date,
        payment.frequency
    )

    db.commit()

    return {
        "message": (
            "Recurring payment processed successfully"
            if status == "SUCCESS"
            else "Recurring payment processing completed"
        ),
        "status": status,
        "amount": float(payment.amount),
        "receiver": receiver.email if receiver else None,
        "failure_reason": reason,
        "next_payment_date": payment.next_payment_date,
        "transaction_id": (
            transaction.transaction_id
            if status == "SUCCESS"
            else None
        )
    }


# GET RECURRING PAYMENT HISTORY

@router.get("/history")
def get_recurring_payment_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    logs = db.query(RecurringPaymentLog).filter(
        RecurringPaymentLog.user_id == current_user.id
    ).order_by(
        RecurringPaymentLog.processed_at.desc()
    ).all()

    return logs


# CANCEL RECURRING PAYMENT

@router.delete("/{payment_id}")
def cancel_recurring_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    payment = db.query(RecurringPayment).filter(
        RecurringPayment.id == payment_id,
        RecurringPayment.user_id == current_user.id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Recurring payment not found"
        )

    db.delete(payment)
    db.commit()

    return {
        "message": "Recurring payment cancelled successfully"
    }