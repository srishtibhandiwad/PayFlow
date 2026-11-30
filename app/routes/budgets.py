from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import func, extract

from app.database import SessionLocal
from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.budget import Budget
from app.models.transaction import Transaction


router = APIRouter(
    prefix="/budgets",
    tags=["Budget Management"]
)


class BudgetRequest(BaseModel):
    category: str = Field(
        pattern="^(Overall|Food|Shopping|Bills|Travel|Entertainment|Other)$"
    )

    amount: Decimal = Field(
        gt=0,
        le=10000000,
        max_digits=12,
        decimal_places=2
    )

    year: int = Field(
        ge=2020,
        le=2100
    )

    month: int = Field(
        ge=1,
        le=12
    )


@router.post("/")
def create_or_update_budget(
    data: BudgetRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    budget = db.query(Budget).filter(
        Budget.user_id == user.id,
        Budget.category == data.category,
        Budget.year == data.year,
        Budget.month == data.month
    ).first()

    if budget:
        budget.amount = data.amount
    else:
        budget = Budget(
            user_id=user.id,
            category=data.category,
            amount=data.amount,
            year=data.year,
            month=data.month
        )

        db.add(budget)

    db.commit()
    db.refresh(budget)

    return {
        "message": "Budget saved successfully",
        "budget_id": budget.id,
        "category": budget.category,
        "amount": float(budget.amount),
        "year": budget.year,
        "month": budget.month
    }


@router.get("/")
def get_budgets(
    year: int = None,
    month: int = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    today = date.today()

    selected_year = year or today.year
    selected_month = month or today.month

    budgets = db.query(Budget).filter(
        Budget.user_id == user.id,
        Budget.year == selected_year,
        Budget.month == selected_month
    ).all()

    results = []

    for budget in budgets:

        spending_query = db.query(
            func.coalesce(func.sum(Transaction.amount), 0)
        ).filter(
            Transaction.sender_id == user.id,
            Transaction.status == "SUCCESS",
            extract("year", Transaction.created_at) == selected_year,
            extract("month", Transaction.created_at) == selected_month
        )

        if budget.category != "Overall":
            spending_query = spending_query.filter(
                Transaction.category == budget.category
            )

        spent = Decimal(str(spending_query.scalar() or 0))
        limit = Decimal(str(budget.amount))

        remaining = limit - spent
        percentage = float((spent / limit) * 100)

        if percentage >= 100:
            alert = "Budget exceeded"
        elif percentage >= 80:
            alert = "Approaching budget limit"
        else:
            alert = "Within budget"

        results.append({
            "id": budget.id,
            "category": budget.category,
            "budget": float(limit),
            "spent": float(spent),
            "remaining": float(remaining),
            "percentage": round(percentage, 2),
            "alert": alert
        })

    return {
        "year": selected_year,
        "month": selected_month,
        "budgets": results
    }


@router.delete("/{budget_id}")
def delete_budget(
    budget_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):

    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == user.id
    ).first()

    if not budget:
        raise HTTPException(
            status_code=404,
            detail="Budget not found"
        )

    db.delete(budget)
    db.commit()

    return {
        "message": "Budget deleted successfully"
    }