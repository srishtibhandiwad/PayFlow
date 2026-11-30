import { useEffect, useState } from "react";
import API from "../services/api";
import "./Transactions.css";

function Transactions() {
    const [transactions, setTransactions] = useState([]);

    // Existing filters
    const [filter, setFilter] = useState("ALL");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [minAmount, setMinAmount] = useState("");
    const [maxAmount, setMaxAmount] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    // New filters
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState("NEWEST");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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

    // FETCH TRANSACTIONS

    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const response = await API.get(
                    "/transactions/history"
                );

                setTransactions(response.data);

            } catch (err) {
                setError(
                    err.response?.data?.detail ||
                    "Unable to load transactions."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchTransactions();
    }, []);

    // CLEAR FILTERS

    const clearFilters = () => {
        setFilter("ALL");
        setSearch("");
        setStatusFilter("ALL");
        setMinAmount("");
        setMaxAmount("");
        setStartDate("");
        setEndDate("");
        setCategoryFilter("ALL");
        setSortBy("NEWEST");
    };

    // GET UNIQUE CATEGORIES

    const categories = [
        ...new Set(
            transactions.map(
                transaction => transaction.category || "Other"
            )
        )
    ].sort();

    // FILTER TRANSACTIONS

    const filteredTransactions = transactions.filter(
        (transaction) => {

            const sent = transaction.sender_id === userId;
            const amount = Number(transaction.amount);

            // SENT / RECEIVED FILTER

            if (filter === "SENT" && !sent) {
                return false;
            }

            if (filter === "RECEIVED" && sent) {
                return false;
            }

            // SEARCH TRANSACTION ID

            if (
                search &&
                !String(transaction.transaction_id)
                    .toLowerCase()
                    .includes(search.toLowerCase())
            ) {
                return false;
            }

            // STATUS FILTER

            if (
                statusFilter !== "ALL" &&
                transaction.status !== statusFilter
            ) {
                return false;
            }

            // CATEGORY FILTER

            if (
                categoryFilter !== "ALL" &&
                (transaction.category || "Other") !== categoryFilter
            ) {
                return false;
            }

            // MINIMUM AMOUNT

            if (
                minAmount !== "" &&
                amount < Number(minAmount)
            ) {
                return false;
            }

            // MAXIMUM AMOUNT

            if (
                maxAmount !== "" &&
                amount > Number(maxAmount)
            ) {
                return false;
            }

            // DATE FILTER

            if (transaction.created_at) {
                const transactionDate = new Date(
                    transaction.created_at
                );

                if (startDate) {
                    const start = new Date(
                        `${startDate}T00:00:00`
                    );

                    if (transactionDate < start) {
                        return false;
                    }
                }

                if (endDate) {
                    const end = new Date(
                        `${endDate}T23:59:59.999`
                    );

                    if (transactionDate > end) {
                        return false;
                    }
                }
            }

            return true;
        }
    );

    // SORT TRANSACTIONS

    const sortedTransactions = [...filteredTransactions].sort(
        (a, b) => {

            const amountA = Number(a.amount);
            const amountB = Number(b.amount);

            const dateA = new Date(a.created_at || 0).getTime();
            const dateB = new Date(b.created_at || 0).getTime();

            switch (sortBy) {

                case "OLDEST":
                    return dateA - dateB;

                case "HIGHEST":
                    return amountB - amountA;

                case "LOWEST":
                    return amountA - amountB;

                case "NEWEST":
                default:
                    return dateB - dateA;
            }
        }
    );

    // EXPORT CSV

    const exportCSV = () => {

        if (sortedTransactions.length === 0) {
            alert("No transactions available to export.");
            return;
        }

        const headers = [
            "Transaction ID",
            "Type",
            "Category",
            "Amount",
            "Status",
            "Date & Time"
        ];

        const rows = sortedTransactions.map(
            (transaction) => {

                const sent =
                    transaction.sender_id === userId;

                return [
                    transaction.transaction_id,
                    sent ? "Sent" : "Received",
                    transaction.category || "Other",
                    transaction.amount,
                    transaction.status,
                    transaction.created_at
                        ? new Date(
                            transaction.created_at
                        ).toLocaleString("en-IN")
                        : "-"
                ];
            }
        );

        const csvContent = [
            headers,
            ...rows
        ].map((row) =>
            row.map((value) =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(",")
        ).join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "PayFlow_Transactions.csv";

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    };

    // FORMAT AMOUNT

    const formatAmount = (amount) =>
        `₹${Number(amount).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    // LOADING

    if (loading) {
        return (
            <h2 className="transaction-loading">
                Loading transactions...
            </h2>
        );
    }

    // UI

    return (
        <div className="transactions-page">

            <h1>Transaction History</h1>

            <p>
                Track and manage all your PayFlow transactions.
            </p>

            {/* TRANSACTION TYPE FILTER */}

            <div className="transaction-filters">

                {["ALL", "SENT", "RECEIVED"].map((type) => (

                    <button
                        key={type}
                        className={
                            filter === type
                                ? "active-filter"
                                : ""
                        }
                        onClick={() => setFilter(type)}
                    >
                        {type === "ALL"
                            ? "All Transactions"
                            : type === "SENT"
                                ? "Sent"
                                : "Received"}
                    </button>

                ))}

            </div>

            {/* ADVANCED FILTERS */}

            <div className="advanced-filters">

                {/* SEARCH */}

                <div className="filter-group">

                    <label>Search Transaction ID</label>

                    <input
                        type="text"
                        placeholder="Enter transaction ID..."
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                    />

                </div>

                {/* STATUS */}

                <div className="filter-group">

                    <label>Status</label>

                    <select
                        value={statusFilter}
                        onChange={(e) =>
                            setStatusFilter(e.target.value)
                        }
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="SUCCESS">Success</option>
                        <option value="FAILED">Failed</option>
                        <option value="BLOCKED">Blocked</option>
                    </select>

                </div>

                {/* CATEGORY */}

                <div className="filter-group">

                    <label>Category</label>

                    <select
                        value={categoryFilter}
                        onChange={(e) =>
                            setCategoryFilter(e.target.value)
                        }
                    >
                        <option value="ALL">All Categories</option>

                        {categories.map(category => (
                            <option
                                key={category}
                                value={category}
                            >
                                {category}
                            </option>
                        ))}

                    </select>

                </div>

                {/* MINIMUM AMOUNT */}

                <div className="filter-group">

                    <label>Minimum Amount (₹)</label>

                    <input
                        type="number"
                        min="0"
                        placeholder="Minimum"
                        value={minAmount}
                        onChange={(e) =>
                            setMinAmount(e.target.value)
                        }
                    />

                </div>

                {/* MAXIMUM AMOUNT */}

                <div className="filter-group">

                    <label>Maximum Amount (₹)</label>

                    <input
                        type="number"
                        min="0"
                        placeholder="Maximum"
                        value={maxAmount}
                        onChange={(e) =>
                            setMaxAmount(e.target.value)
                        }
                    />

                </div>

                {/* START DATE */}

                <div className="filter-group">

                    <label>From Date</label>

                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) =>
                            setStartDate(e.target.value)
                        }
                    />

                </div>

                {/* END DATE */}

                <div className="filter-group">

                    <label>To Date</label>

                    <input
                        type="date"
                        value={endDate}
                        min={startDate || undefined}
                        onChange={(e) =>
                            setEndDate(e.target.value)
                        }
                    />

                </div>

                {/* SORTING */}

                <div className="filter-group">

                    <label>Sort Transactions</label>

                    <select
                        value={sortBy}
                        onChange={(e) =>
                            setSortBy(e.target.value)
                        }
                    >
                        <option value="NEWEST">
                            Newest First
                        </option>

                        <option value="OLDEST">
                            Oldest First
                        </option>

                        <option value="HIGHEST">
                            Highest Amount
                        </option>

                        <option value="LOWEST">
                            Lowest Amount
                        </option>

                    </select>

                </div>

                {/* CLEAR FILTERS */}

                <button
                    className="clear-filters-btn"
                    onClick={clearFilters}
                >
                    Clear Filters
                </button>

            </div>

            {/* ERROR */}

            {error && (
                <p className="transaction-error">
                    {error}
                </p>
            )}

            {/* RESULTS AND EXPORT */}

            {!error && (

                <div className="transaction-results-row">

                    <div className="transaction-results">

                        Showing{" "}
                        <strong>
                            {sortedTransactions.length}
                        </strong>{" "}

                        of{" "}

                        <strong>
                            {transactions.length}
                        </strong>{" "}

                        transactions

                    </div>

                    <button
                        className="export-csv-btn"
                        onClick={exportCSV}
                        disabled={sortedTransactions.length === 0}
                    >
                        ↓ Export CSV
                    </button>

                </div>

            )}

            {/* EMPTY STATE */}

            {!error && sortedTransactions.length === 0 && (

                <div className="empty-transactions">

                    <h3>No transactions found</h3>

                    <p>
                        Try changing or clearing your filters.
                    </p>

                </div>

            )}

            {/* TRANSACTION TABLE */}

            {!error && sortedTransactions.length > 0 && (

                <div className="transaction-table-container">

                    <table>

                        <thead>

                            <tr>
                                <th>Transaction ID</th>
                                <th>Type</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Date & Time</th>
                            </tr>

                        </thead>

                        <tbody>

                            {sortedTransactions.map(
                                (transaction) => {

                                    const sent =
                                        transaction.sender_id === userId;

                                    return (

                                        <tr
                                            key={transaction.transaction_id}
                                        >

                                            <td>
                                                {transaction.transaction_id.slice(
                                                    0,
                                                    12
                                                )}
                                            </td>

                                            <td
                                                className={
                                                    sent
                                                        ? "sent"
                                                        : "received"
                                                }
                                            >
                                                {sent
                                                    ? "↑ Sent"
                                                    : "↓ Received"}
                                            </td>

                                            <td>
                                                {transaction.category || "Other"}
                                            </td>

                                            <td>
                                                {formatAmount(
                                                    transaction.amount
                                                )}
                                            </td>

                                            <td>

                                                <span
                                                    className={
                                                        transaction.status === "SUCCESS"
                                                            ? "transaction-success"
                                                            : "transaction-other"
                                                    }
                                                >
                                                    {transaction.status}
                                                </span>

                                            </td>

                                            <td>
                                                {transaction.created_at
                                                    ? new Date(
                                                        transaction.created_at
                                                    ).toLocaleString("en-IN")
                                                    : "-"}
                                            </td>

                                        </tr>

                                    );
                                }
                            )}

                        </tbody>

                    </table>

                </div>

            )}

        </div>
    );
}

export default Transactions;