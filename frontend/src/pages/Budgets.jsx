import { useState, useEffect, useCallback } from "react";
import API from "../services/api";
import "./Budgets.css";

function Budgets() {
    const today = new Date();

    const [selectedMonth, setSelectedMonth] = useState(
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
    );

    const [budgets, setBudgets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [category, setCategory] = useState("Food");
    const [amount, setAmount] = useState("");

    const categories = [
        "Overall",
        "Food",
        "Shopping",
        "Bills",
        "Travel",
        "Entertainment",
        "Other"
    ];

    const formatMoney = (value) =>
        `₹${Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    const fetchBudgets = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [year, month] = selectedMonth.split("-");

            const response = await API.get("/budgets/", {
                params: {
                    year: Number(year),
                    month: Number(month)
                }
            });

            setBudgets(response.data.budgets || []);

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load budgets."
            );
        } finally {
            setLoading(false);
        }
    }, [selectedMonth]);

    useEffect(() => {
        fetchBudgets();
    }, [fetchBudgets]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (!amount || Number(amount) <= 0) {
            setError("Please enter a valid budget amount.");
            return;
        }

        const [year, month] = selectedMonth.split("-");

        try {
            await API.post("/budgets/", {
                category: category,
                amount: Number(amount),
                year: Number(year),
                month: Number(month)
            });

            setMessage(`${category} budget saved successfully!`);
            setAmount("");

            await fetchBudgets();

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to save budget."
            );
        }
    };

    const handleDelete = async (budgetId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this budget?"
        );

        if (!confirmed) return;

        try {
            await API.delete(`/budgets/${budgetId}`);

            setMessage("Budget deleted successfully!");

            await fetchBudgets();

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to delete budget."
            );
        }
    };

    const getProgressColor = (percentage) => {
        if (percentage >= 100) return "#ef4444";
        if (percentage >= 80) return "#f59e0b";
        return "#22c55e";
    };

    const getAlertClass = (alert) => {
        if (alert === "Budget exceeded") return "budget-danger";
        if (alert === "Approaching budget limit") return "budget-warning";
        return "budget-success";
    };

    const totalBudget = budgets
        .reduce((sum, item) => sum + item.budget, 0);

    const totalSpent = budgets
        .reduce((sum, item) => sum + item.spent, 0);

    return (
        <div className="budgets-page">

            {/* Heading */}

            <div className="budgets-heading">
                <div>
                    <h1>Budget Management</h1>
                    <p>Plan your spending and stay financially disciplined.</p>
                </div>
            </div>

            {/* Month Selection */}

            <div className="budget-month-selector">
                <label>Select Month</label>

                <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => {
                        setSelectedMonth(e.target.value);
                        setMessage("");
                        setError("");
                    }}
                />
            </div>

            {/* Summary Cards */}

            <div className="budget-summary">

                <div className="budget-summary-card">
                    <h3>Total Budget Limits</h3>
                    <h2>{formatMoney(totalBudget)}</h2>
                </div>

                <div className="budget-summary-card">
                    <h3>Total Spending</h3>
                    <h2>{formatMoney(totalSpent)}</h2>
                </div>

                <div className="budget-summary-card">
                    <h3>Remaining</h3>
                    <h2>{formatMoney(totalBudget - totalSpent)}</h2>
                </div>

            </div>

            {/* Create Budget */}

            <div className="budget-form-card">

                <h2>Set Your Budget</h2>

                <form onSubmit={handleSubmit}>

                    <div className="budget-form-group">
                        <label>Category</label>

                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        >
                            {categories.map((item) => (
                                <option key={item} value={item}>
                                    {item === "Overall"
                                        ? "Overall Monthly Budget"
                                        : item}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="budget-form-group">
                        <label>Budget Amount (₹)</label>

                        <input
                            type="number"
                            placeholder="Enter budget amount"
                            min="0.01"
                            max="10000000"
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="budget-submit-btn">
                        Save Budget
                    </button>

                </form>

                {message && (
                    <p className="budget-message">{message}</p>
                )}

                {error && (
                    <p className="budget-error">{error}</p>
                )}

            </div>

            {/* Budget Progress */}

            <div className="budget-list-section">

                <h2>Your Budget Progress</h2>

                {loading ? (
                    <p>Loading budgets...</p>
                ) : budgets.length === 0 ? (
                    <div className="no-budgets">
                        <h3>No budgets created yet.</h3>
                        <p>Create your first budget to start tracking expenses.</p>
                    </div>
                ) : (

                    <div className="budget-grid">

                        {budgets.map((item) => (

                            <div className="budget-card" key={item.id}>

                                <div className="budget-card-heading">

                                    <h3>{item.category} Budget</h3>

                                    <button
                                        className="budget-delete-btn"
                                        onClick={() => handleDelete(item.id)}
                                    >
                                        Delete
                                    </button>

                                </div>

                                <div className="budget-amounts">

                                    <div>
                                        <span>Budget Limit</span>
                                        <strong>{formatMoney(item.budget)}</strong>
                                    </div>

                                    <div>
                                        <span>Spent</span>
                                        <strong>{formatMoney(item.spent)}</strong>
                                    </div>

                                    <div>
                                        <span>Remaining</span>
                                        <strong className={
                                            item.remaining < 0
                                                ? "negative-amount"
                                                : ""
                                        }>
                                            {formatMoney(item.remaining)}
                                        </strong>
                                    </div>

                                </div>

                                <div className="budget-progress-info">

                                    <span>Spending Progress</span>

                                    <strong>
                                        {item.percentage.toFixed(1)}%
                                    </strong>

                                </div>

                                <div className="budget-progress-bar">

                                    <div
                                        className="budget-progress-fill"
                                        style={{
                                            width: `${Math.min(item.percentage, 100)}%`,
                                            backgroundColor: getProgressColor(item.percentage)
                                        }}
                                    />

                                </div>

                                <div className={`budget-alert ${getAlertClass(item.alert)}`}>
                                    {item.alert === "Budget exceeded"
                                        ? "⚠️"
                                        : item.alert === "Approaching budget limit"
                                            ? "⚡"
                                            : "✓"
                                    } {item.alert}
                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </div>
    );
}

export default Budgets;