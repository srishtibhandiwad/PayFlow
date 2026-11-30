# 💳 PayFlow – Smart Payment & Fraud Detection System

PayFlow is a full-stack fintech application that combines simulated digital payments, hybrid fraud detection, transaction security, recurring payment management, and personal financial analytics.

The project aims to demonstrate how modern web technologies and machine learning can be integrated to build a smarter payment management platform.

## 🚀 Key Features

### 1. Digital Wallet
- User registration and login.
- JWT-based authentication.
- Wallet balance management.
- Simulated money transfers between users.
- Transaction history.

### 2. Hybrid Fraud Detection
- Rule-based fraud detection.
- Machine Learning-based fraud prediction.
- Suspicious transaction identification.
- Fraud logs and alerts.
- Automatic blocking of high-risk transactions.

### 3. Transaction Security
- Transaction PIN verification.
- Failed PIN attempt restrictions.
- Temporary PIN lockout.
- Transaction validation.

### 4. Financial Dashboard
- Total transactions.
- Total money sent and received.
- Wallet balance overview.
- Fraud alerts and blocked transactions.
- Transaction activity charts.
- Monthly spending trends.
- Category-wise spending analytics.
- Income versus expenses visualization.

### 5. Budget Management
- Create and manage budgets.
- Track category-wise spending.
- Visual budget progress indicators.
- Alerts when spending reaches 80% of the budget.

### 6. Recurring Payments
- Create recurring payment schedules.
- Pause and resume payments.
- Manually process due payments.
- View recurring payment history.

### 7. Advanced Transaction Management
- Search transactions by ID.
- Filter sent and received transactions.
- Filter by transaction status.
- Filter by amount and date.
- Sort transactions.
- Export filtered transactions as CSV.

### 8. Notifications
- Payment notifications.
- Fraud alerts.
- Read and unread notification tracking.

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
| API Testing | Swagger UI |

## 🏗️ System Architecture

PayFlow follows a client-server architecture.

```text
             USER
               |
               v
       REACT FRONTEND
          (Vite)
               |
               v
        FASTAPI BACKEND
               |
       +-------+-------+
       |       |       |
       v       v       v
    Wallet  Fraud   Authentication
   Services Detection    (JWT)
       |       |
       +-------+
               |
               v
        POSTGRESQL DATABASE
               |
               v
       TRANSACTION RECORDS
```

## 🧠 Fraud Detection Approach

PayFlow combines two approaches:

**Rule-Based Detection**
- Identifies unusually large transactions.
- Monitors frequent transactions.
- Calculates risk scores.
- Blocks or flags suspicious activity.

**Machine Learning Detection**
- Uses a Random Forest classification model.
- Predicts potentially fraudulent transactions.
- Integrates ML predictions into the payment workflow.

The current model is an experimental prototype trained on a small synthetic dataset. It is not validated for real-world financial fraud detection.

## 📂 Project Structure

```text
PayFlow/
│
├── app/
│   ├── main.py
│   ├── models/
│   ├── routes/
│   ├── schemas/
│   └── services/
│
├── ml/
│   ├── dataset/
│   ├── fraud_model.pkl
│   └── train_model.py
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   └── package.json
│
├── venv/
├── requirements.txt
├── init_db.py
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

- Python 3.11+
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd payflow
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your actual repository URL.

### 2. Set Up the Backend

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure PostgreSQL

Create a PostgreSQL database named:

```sql
CREATE DATABASE payflow_db;
```

Configure your database password using the `DB_PASSWORD` environment variable as expected by the application.

### 4. Initialize the Database

```bash
python init_db.py
```

### 5. Start the Backend

```bash
python -m uvicorn app.main:app --reload
```

Backend URL:

http://127.0.0.1:8000

Swagger API documentation:

http://127.0.0.1:8000/docs

### 6. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173

## 🔮 Future Enhancements

- Improve fraud detection using larger, more representative datasets.
- Add model evaluation and performance metrics.
- Integrate real-time fraud monitoring.
- Explore QR-code-based simulated payments.
- Improve transaction security and audit logging.
- Introduce automated recurring payment processing.
- Deploy the application to a cloud platform.

## ⚠️ Disclaimer

PayFlow is an educational fintech prototype.

- Payments are simulated within the application.
- No actual bank accounts or UPI networks are connected.
- Recurring payments are manually processed when due.
- The fraud detection model is experimental.

This application is not intended for processing real financial transactions.

## 👩‍💻 Author

**Srishti Bhandiwad**

Third-Year Computer Science Engineering Student

RNS Institute of Technology

---

⭐ If you find this project interesting, consider giving the repository a star!