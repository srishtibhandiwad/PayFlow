from app.database import Base, engine, SessionLocal
from app.models.budget import Budget
from app.models.user import User
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.models.fraud_log import FraudLog
from app.models.contact import Contact
from app.models.notification import Notification
from app.models.transaction_pin import TransactionPin
from app.models.recurring_payment import RecurringPayment
from app.models.recurring_payment_log import RecurringPaymentLog
# Create missing database tables
Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    users = db.query(User).all()

    for user in users:

        wallet = db.query(Wallet).filter(
            Wallet.user_id == user.id
        ).first()

        if not wallet:
            db.add(
                Wallet(
                    user_id=user.id,
                    balance=0
                )
            )

    db.commit()

finally:
    db.close()

print("PayFlow database updated successfully!")