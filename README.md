# 💳 PayFlow – Smart Payment & Fraud Detection System

A full-stack smart payment application built using **React.js, FastAPI, PostgreSQL, and Machine Learning**. PayFlow simulates digital wallet transactions and incorporates hybrid fraud detection to identify potentially suspicious payment activity.

## 📸 Application Preview

![PayFlow Dashboard](screenshots/dashboard.png)

---

## 🚀 Overview

PayFlow is a smart digital wallet application designed to demonstrate secure payment workflows, transaction management, financial analytics, and intelligent fraud detection.

The application combines traditional rule-based fraud detection with a machine learning model to evaluate transactions and identify potentially fraudulent activity.

It also provides budgeting tools, recurring payment management, transaction tracking, and notifications through an interactive dashboard.

## ✨ Features

### 🔐 Authentication & Security
- User registration and login.
- JWT-based authentication.
- Secure transaction PIN verification.
- Temporary account lockout after repeated incorrect PIN attempts.

### 💰 Digital Wallet
- Simulated wallet balance.
- Add funds to wallet.
- Transfer money between registered users.
- Real-time balance updates.
- Transaction history.

### 🤖 Hybrid Fraud Detection
- Rule-based fraud detection.
- Machine learning-based fraud prediction.
- Transaction risk evaluation.
- Suspicious transaction blocking.

### 📊 Financial Dashboard
- Wallet balance overview.
- Total transaction statistics.
- Spending analytics.
- Interactive charts.
- Recent transaction summaries.

### 📁 Transaction Management
- View transaction history.
- Search transactions.
- Filter by transaction type and status.
- Filter by amount and date.
- Sort transaction records.
- Export transaction history as CSV.

### 🎯 Budget Management
- Create and manage budgets.
- Track spending against budget limits.
- View budget utilization.
- Receive alerts when spending reaches 80% of the budget.

### 🔁 Recurring Payments
- Create recurring payment schedules.
- Pause and resume recurring payments.
- Delete scheduled payments.
- Manually process due payments.
- Maintain recurring payment history.

### 👥 Contacts
- Manage payment contacts.
- Select registered users for transfers.

### 🔔 Notifications
- Transaction notifications.
- Unread notification indicators.
- Mark notifications as read.
- Track unread notification counts.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JWT |
| Machine Learning | Scikit-learn |
| Data Processing | Pandas, NumPy |
| Data Visualization | Recharts |
| API Documentation | Swagger UI |

---

## 🏗️ System Architecture

```text
                  PAYFLOW APPLICATION

              ┌──────────────────────┐
              │     React Frontend   │
              │                      │
              │ Dashboard            │
              │ Wallet               │
              │ Transactions         │
              │ Budgets              │
              │ Fraud Detection      │
              │ Notifications        │
              └──────────┬───────────┘
                         │
                         │ REST API
                         ▼
              ┌──────────────────────┐
              │    FastAPI Backend   │
              │                      │
              │ Authentication       │
              │ Wallet Management    │
              │ Transaction Handling │
              │ Budget Management    │
              │ Notification System  │
              │ Fraud Detection      │
              └──────────┬───────────┘
                         │
              ┌──────────┴───────────┐
              │                      │
              ▼                      ▼
    ┌──────────────────┐   ┌──────────────────┐
    │   PostgreSQL     │   │  ML Fraud Model  │
    │                  │   │                  │
    │ Users            │   │ Scikit-learn     │
    │ Wallets          │   │ Random Forest    │
    │ Transactions     │   │ Classification  │
    │ Notifications    │   └──────────────────┘
    │ Budgets          │
    └──────────────────┘
```

---

## 🧠 Fraud Detection Approach

PayFlow uses a hybrid fraud detection approach:

**1. Rule-Based Detection**

Evaluates transaction conditions using predefined rules to identify suspicious payment activity.

**2. Machine Learning Detection**

Uses a Random Forest classification model developed with Scikit-learn to predict whether a transaction may be fraudulent.

The model uses transaction-related features such as:
- Transaction amount
- Transaction count
- Transaction hour
- Account age

**Note:** The current model is trained on a small synthetic dataset for demonstration purposes. It is not a production-validated financial fraud detection system.

---

## 📂 Project Structure

```text
PayFlow/
│
├── app/
│   ├── main.py
│   ├── database.py
│   ├── models/
│   ├── routes/
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── ml/
│   ├── dataset/
│   │   └── transactions.csv
│   └── fraud_model.pkl
│
├── screenshots/
│   └── dashboard.png
│
├── .gitignore
├── README.md
└── requirements.txt
```

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Python 3.11 or later
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/srishtibhandiwad/PayFlow.git
```

### 2. Navigate to the Project

```bash
cd PayFlow
```

### 3. Backend Setup

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

### 4. Database Configuration

Create a PostgreSQL database named:

```sql
CREATE DATABASE payflow_db;
```

Configure your database password using the `DB_PASSWORD` environment variable.

Ensure PostgreSQL is running before starting the backend.

### 5. Start the Backend

From the project root:

```bash
python -m uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 6. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

---

## 🧪 Testing

The following application workflows have been manually tested:

- User registration and login.
- Wallet-to-wallet money transfers.
- Transaction PIN verification and temporary lockout.
- Budget creation and spending alerts.
- Fraud detection and suspicious transaction blocking.
- Recurring payment creation, pause, and resume.
- Transaction search, filtering, sorting, and CSV export.
- Dashboard analytics and charts.
- Notification visibility and read status.

---

## 🔮 Future Enhancements

- Improve fraud detection with larger, realistic datasets.
- Integrate more advanced machine learning models.
- Add automated recurring payment processing.
- Improve transaction risk analysis.
- Add enhanced security monitoring.
- Deploy the application to a cloud platform.
- Develop a mobile-friendly application.

---

## ⚠️ Disclaimer

PayFlow is an educational and portfolio project developed to demonstrate full-stack development, database management, payment workflow simulation, and machine learning integration.

It does not process real money, connect to banking networks, or provide actual financial services. Recurring payments are manually triggered simulations. The fraud detection model is experimental and is not intended for real-world financial decisions.

---

## 👩‍💻 Author

**Srishti Bhandiwad**

Third-Year Computer Science Engineering Student


GitHub: [@srishtibhandiwad](https://github.com/srishtibhandiwad)

---

⭐ If you find this project interesting, consider giving the repository a star!