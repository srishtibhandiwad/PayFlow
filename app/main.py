from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.users import router as user_router
from app.routes.wallets import router as wallet_router
from app.routes.transactions import router as transaction_router
from app.routes.fraud import router as fraud_router
from app.routes.analytics import router as analytics_router
from app.routes.contacts import router as contact_router
from app.routes.notifications import router as notification_router
from app.routes.pins import router as pin_router
from app.routes.budgets import router as budget_router
from app.routes.recurring_payments import router as recurring_payment_router


app = FastAPI(
    title="PayFlow API",
    description="Smart Payment and Fraud Detection System"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# REGISTER API ROUTERS

app.include_router(user_router)
app.include_router(wallet_router)
app.include_router(transaction_router)
app.include_router(fraud_router)
app.include_router(analytics_router)
app.include_router(contact_router)
app.include_router(notification_router)
app.include_router(pin_router)
app.include_router(budget_router)
app.include_router(recurring_payment_router)


@app.get("/")
def home():
    return {"message": "Welcome to PayFlow!"}


@app.get("/health")
def health():
    return {"status": "healthy"}