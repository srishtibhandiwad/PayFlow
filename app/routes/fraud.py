from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.dependencies import get_db, get_current_user
from app.models.fraud_log import FraudLog
from app.models.user import User
from app.schemas.fraud import FraudResponse

router = APIRouter(
    prefix="/fraud",
    tags=["Fraud Detection"]
)


@router.get("/history", response_model=list[FraudResponse])
def fraud_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    logs = db.query(FraudLog).filter(
        FraudLog.user_id == user.id
    ).order_by(
        FraudLog.created_at.desc()
    ).all()

    return logs