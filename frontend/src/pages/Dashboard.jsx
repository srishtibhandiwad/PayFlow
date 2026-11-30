import { useEffect, useState } from "react";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    PieChart,
    Pie,
    Cell,
    Legend
} from "recharts";

import API from "../services/api";
import "./Dashboard.css";

function Dashboard({ onLogout }) {
    const [summary, setSummary] = useState({});
    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState([]);
    const [categorySpending, setCategorySpending] = useState([]);
    const [monthlySpending, setMonthlySpending] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const categoryColors = [
        "#6366f1",
        "#22c55e",
        "#f59e0b",
        "#ec4899",
        "#06b6d4",
        "#8b5cf6"
    ];

    // GET USER ID FROM JWT

    const getUserId = () => {
        try {
            const token = localStorage.getItem("access_token");

            if (!token) return null;

            const payload = token.split(".")[1];

            const base64 = payload
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            const decoded = JSON.parse(
                atob(
                    base64.padEnd(
                        Math.ceil(base64.length / 4) * 4,
                        "="
                    )
                )
            );

            return Number(decoded.sub);

        } catch {
            return null;
        }
    };

    const userId = getUserId();

    // FETCH DASHBOARD DATA

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const [
                    summaryRes,
                    balanceRes,
                    transactionsRes,
                    categoryRes,
                    monthlyRes
                ] = await Promise.all([
                    API.get("/analytics/summary"),
                    API.get("/wallet/balance"),
                    API.get("/transactions/history"),
                    API.get("/analytics/category-spending"),
                    API.get("/analytics/monthly-spending")
                ]);

                setSummary(summaryRes.data);

                setBalance(
                    Number(balanceRes.data.balance || 0)
                );

                setTransactions(
                    Array.isArray(transactionsRes.data)
                        ? transactionsRes.data
                        : []
                );

                setCategorySpending(
                    categoryRes.data.category_spending || []
                );

                setMonthlySpending(
                    monthlyRes.data.monthly_spending || []
                );

            } catch (err) {
                if (err.response?.status === 401) {
                    onLogout();
                    return;
                }

                setError("Unable to load dashboard data.");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, [onLogout]);

    // CURRENCY FORMATTER

    const formatMoney = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    // SUCCESSFUL TRANSACTIONS

    const successfulTransactions = transactions.filter(
        transaction => transaction.status === "SUCCESS"
    );

    const successfulCount = successfulTransactions.length;

    const totalCount = transactions.length;

    const successRate = totalCount > 0
        ? ((successfulCount / totalCount) * 100).toFixed(1)
        : 0;

    // FAILED AND BLOCKED TRANSACTIONS

    const unsuccessfulCount = transactions.filter(
        transaction =>
            transaction.status === "FAILED" ||
            transaction.status === "BLOCKED"
    ).length;

    // TRANSACTION ACTIVITY

    const dailyData = {};

    transactions.forEach((transaction) => {
        if (!transaction.created_at) return;

        const date = new Date(transaction.created_at)
            .toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short"
            });

        dailyData[date] = (dailyData[date] || 0) + 1;
    });

    const transactionChartData = Object.entries(dailyData)
        .map(([date, count]) => ({
            date,
            count
        }))
        .slice(-7);

    // MONEY FLOW

    const moneyChartData = [
        {
            name: "Sent",
            value: Number(summary.total_sent || 0)
        },
        {
            name: "Received",
            value: Number(summary.total_received || 0)
        }
    ];

    // MONTHLY SPENDING

    const monthlyChartData = monthlySpending.map((item) => ({
        month: new Date(
            Number(item.year),
            Number(item.month) - 1
        ).toLocaleDateString("en-IN", {
            month: "short",
            year: "2-digit"
        }),

        amount: Number(item.amount || 0)
    }));

    // CATEGORY SPENDING

    const categoryChartData = categorySpending.map((item) => ({
        name: item.category || "Other",
        value: Number(item.amount || 0)
    }));

    // MONTHLY INCOME VS EXPENSES

    const monthlyCashFlow = {};

    successfulTransactions.forEach((transaction) => {
        if (!transaction.created_at) return;

        const date = new Date(transaction.created_at);

        if (Number.isNaN(date.getTime())) return;

        const key = `${date.getFullYear()}-${String(
            date.getMonth() + 1
        ).padStart(2, "0")}`;

        const monthName = date.toLocaleDateString("en-IN", {
            month: "short",
            year: "2-digit"
        });

        if (!monthlyCashFlow[key]) {
            monthlyCashFlow[key] = {
                month: monthName,
                income: 0,
                expenses: 0
            };
        }

        const amount = Number(transaction.amount || 0);

        if (Number(transaction.sender_id) === userId) {
            monthlyCashFlow[key].expenses += amount;
        } else {
            monthlyCashFlow[key].income += amount;
        }
    });

    const cashFlowChartData = Object.entries(monthlyCashFlow)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([, value]) => value);

    // SUCCESS RATE CHART

    const successChartData = [
        {
            name: "Successful",
            value: successfulCount
        },
        {
            name: "Unsuccessful",
            value: unsuccessfulCount
        }
    ];

    if (loading) {
        return (
            <h2 className="dashboard-loading">
                Loading dashboard...
            </h2>
        );
    }

    if (error) {
        return (
            <h2 className="dashboard-error">
                {error}
            </h2>
        );
    }

    return (
        <div className="dashboard">

            {/* DASHBOARD HEADING */}

            <div className="dashboard-heading">
                <div>
                    <h1>Welcome to PayFlow!</h1>
                    <p>Your financial activity at a glance.</p>
                </div>
            </div>

            {/* DASHBOARD CARDS */}

            <div className="dashboard-cards">

                <div className="dashboard-card">
                    <h3>Wallet Balance</h3>
                    <h2>{formatMoney(balance)}</h2>
                </div>

                <div className="dashboard-card">
                    <h3>Total Transactions</h3>
                    <h2>{totalCount}</h2>
                </div>

                <div className="dashboard-card">
                    <h3>Total Sent</h3>
                    <h2>{formatMoney(summary.total_sent)}</h2>
                </div>

                <div className="dashboard-card">
                    <h3>Total Received</h3>
                    <h2>{formatMoney(summary.total_received)}</h2>
                </div>

                <div className="dashboard-card">
                    <h3>Fraud Alerts</h3>
                    <h2>{summary.fraud_alerts || 0}</h2>
                </div>

                <div className="dashboard-card">
                    <h3>Blocked Transactions</h3>
                    <h2>{summary.blocked_transactions || 0}</h2>
                </div>

                <div className="dashboard-card">
                    <h3>Successful Transactions</h3>
                    <h2>{successfulCount}</h2>
                </div>

                <div className="dashboard-card">
                    <h3>Success Rate</h3>
                    <h2>{successRate}%</h2>
                </div>

            </div>

            {/* TRANSACTION ACTIVITY AND MONEY FLOW */}

            <div className="dashboard-charts">

                <div className="chart-card">
                    <h3>Transaction Activity</h3>

                    {transactionChartData.length === 0 ? (
                        <p>No transaction data available yet.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={transactionChartData}>
                                <CartesianGrid strokeDasharray="3 3" />

                                <XAxis dataKey="date" />

                                <YAxis allowDecimals={false} />

                                <Tooltip />

                                <Bar
                                    dataKey="count"
                                    fill="#6366f1"
                                    name="Transactions"
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

                <div className="chart-card">
                    <h3>Money Flow</h3>

                    {moneyChartData.every(
                        item => item.value === 0
                    ) ? (
                        <p>No money flow data available yet.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={moneyChartData}
                                    dataKey="value"
                                    nameKey="name"
                                    outerRadius={95}
                                    label
                                >
                                    <Cell fill="#6366f1" />
                                    <Cell fill="#22c55e" />
                                </Pie>

                                <Tooltip
                                    formatter={value => formatMoney(value)}
                                />

                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

            </div>

            {/* SPENDING INSIGHTS */}

            <div className="dashboard-charts">

                <div className="chart-card">
                    <h3>Spending by Category</h3>

                    {categoryChartData.length === 0 ? (
                        <p>
                            No spending data available yet.
                            Make a transaction to see your insights.
                        </p>
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={categoryChartData}
                                    dataKey="value"
                                    nameKey="name"
                                    outerRadius={100}
                                    label
                                >
                                    {categoryChartData.map(
                                        (entry, index) => (
                                            <Cell
                                                key={`category-${index}`}
                                                fill={
                                                    categoryColors[
                                                        index % categoryColors.length
                                                    ]
                                                }
                                            />
                                        )
                                    )}
                                </Pie>

                                <Tooltip
                                    formatter={value => formatMoney(value)}
                                />

                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

                <div className="chart-card">
                    <h3>Monthly Spending Trends</h3>

                    {monthlyChartData.length === 0 ? (
                        <p>
                            No monthly spending data available yet.
                        </p>
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={monthlyChartData}>
                                <CartesianGrid strokeDasharray="3 3" />

                                <XAxis dataKey="month" />

                                <YAxis />

                                <Tooltip
                                    formatter={value => formatMoney(value)}
                                />

                                <Bar
                                    dataKey="amount"
                                    fill="#22c55e"
                                    name="Monthly Spending"
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

            </div>

            {/* MONTHLY INCOME VS EXPENSES */}

            <div className="dashboard-charts">

                <div className="chart-card">
                    <h3>Monthly Income vs Expenses</h3>

                    <p>
                        Compare your money received and money sent each month.
                    </p>

                    {cashFlowChartData.length === 0 ? (
                        <p>No monthly cash flow data available yet.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={320}>
                            <BarChart data={cashFlowChartData}>

                                <CartesianGrid strokeDasharray="3 3" />

                                <XAxis dataKey="month" />

                                <YAxis />

                                <Tooltip
                                    formatter={value => formatMoney(value)}
                                />

                                <Legend />

                                <Bar
                                    dataKey="income"
                                    fill="#22c55e"
                                    name="Income"
                                />

                                <Bar
                                    dataKey="expenses"
                                    fill="#6366f1"
                                    name="Expenses"
                                />

                            </BarChart>
                        </ResponsiveContainer>
                    )}

                </div>

                {/* TRANSACTION SUCCESS RATE */}

                <div className="chart-card">
                    <h3>Transaction Success Rate</h3>

                    <h2 className="success-rate-value">
                        {successRate}%
                    </h2>

                    {totalCount === 0 ? (
                        <p>No transactions available yet.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={230}>
                            <PieChart>
                                <Pie
                                    data={successChartData}
                                    dataKey="value"
                                    nameKey="name"
                                    outerRadius={85}
                                    label
                                >
                                    <Cell fill="#22c55e" />
                                    <Cell fill="#f59e0b" />
                                </Pie>

                                <Tooltip />

                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    )}

                    <p>
                        {successfulCount} successful out of {totalCount} transactions.
                    </p>

                </div>

            </div>

            {/* RECENT TRANSACTIONS */}

            <div className="recent-transactions">

                <h2>Recent Transactions</h2>

                {transactions.length === 0 ? (
                    <p>No transactions yet.</p>
                ) : (
                    <div className="recent-table-wrapper">

                        <table>

                            <thead>
                                <tr>
                                    <th>Transaction ID</th>
                                    <th>Amount</th>
                                    <th>Category</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>

                                {[...transactions]
                                    .sort(
                                        (a, b) =>
                                            new Date(b.created_at || 0) -
                                            new Date(a.created_at || 0)
                                    )
                                    .slice(0, 5)
                                    .map((transaction) => (

                                        <tr
                                            key={transaction.transaction_id}
                                        >

                                            <td>
                                                {String(
                                                    transaction.transaction_id
                                                ).slice(0, 12)}
                                            </td>

                                            <td>
                                                {formatMoney(transaction.amount)}
                                            </td>

                                            <td>
                                                {transaction.category || "Other"}
                                            </td>

                                            <td>
                                                {transaction.status}
                                            </td>

                                            <td>
                                                {transaction.created_at
                                                    ? new Date(
                                                        transaction.created_at
                                                    ).toLocaleString("en-IN")
                                                    : "-"}
                                            </td>

                                        </tr>

                                    ))}

                            </tbody>

                        </table>

                    </div>
                )}

            </div>

        </div>
    );
}

export default Dashboard;