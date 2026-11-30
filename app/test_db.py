from app.database import engine

try:
    with engine.connect() as connection:
        print("PayFlow connected to PostgreSQL!")
except Exception as e:
    print("Connection failed:", e)