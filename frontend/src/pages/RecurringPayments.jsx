import { useEffect, useState } from "react";
import API from "../services/api";
import "./RecurringPayments.css";

function RecurringPayments() {
    const [payments, setPayments] = useState([]);
    const [contacts, setContacts] = useState([]);
    const [history, setHistory] = useState([]);

    const [loading, setLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);

    const [form, setForm] = useState({
        receiver_email: "",
        amount: "",
        frequency: "MONTHLY",
        description: "",
        next_payment_date: "",
        pin: ""
    });

    // FETCH SCHEDULES

    const fetchPayments = async () => {
        try {
            const response = await API.get("/recurring-payments/");
            setPayments(response.data);
        } catch (error) {
            console.error("Failed to load payments", error);
        } finally {
            setLoading(false);
        }
    };

    // FETCH CONTACTS

    const fetchContacts = async () => {
        try {
            const response = await API.get("/contacts/");
            setContacts(response.data);
        } catch (error) {
            console.error("Failed to load contacts", error);
        }
    };

    // FETCH PAYMENT HISTORY

    const fetchHistory = async () => {
        setHistoryLoading(true);

        try {
            const response = await API.get(
                "/recurring-payments/history"
            );

            setHistory(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (error) {
            console.error("Failed to load payment history", error);
        } finally {
            setHistoryLoading(false);
        }
    };

    useEffect(() => {
        fetchPayments();
        fetchContacts();
        fetchHistory();
    }, []);

    // SUMMARY

    const activeCount = payments.filter(
        payment => payment.is_active
    ).length;

    const pausedCount = payments.filter(
        payment => !payment.is_active
    ).length;

    const totalAmount = payments.reduce(
        (total, payment) => total + Number(payment.amount),
        0
    );

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    // CREATE RECURRING PAYMENT

    const createPayment = async (e) => {
        e.preventDefault();

        if (Number(form.amount) <= 0) {
            alert("Please enter a valid amount.");
            return;
        }

        if (!/^\d{4,6}$/.test(form.pin)) {
            alert("Enter a valid 4 to 6 digit transaction PIN.");
            return;
        }

        if (new Date(form.next_payment_date).getTime() <= Date.now()) {
            alert("Please select a future payment date.");
            return;
        }

        setSubmitting(true);

        try {
            await API.post("/recurring-payments/", {
                receiver_email: form.receiver_email,
                amount: Number(form.amount),
                frequency: form.frequency,
                description: form.description || null,
                next_payment_date: new Date(
                    form.next_payment_date
                ).toISOString(),
                pin: form.pin
            });

            alert("Recurring payment scheduled successfully!");

            setForm({
                receiver_email: "",
                amount: "",
                frequency: "MONTHLY",
                description: "",
                next_payment_date: "",
                pin: ""
            });

            await fetchPayments();

        } catch (error) {
            const detail = error.response?.data?.detail;

            alert(
                typeof detail === "string"
                    ? detail
                    : detail?.message || "Unable to schedule payment"
            );
        } finally {
            setSubmitting(false);
        }
    };

    // PAUSE / RESUME

    const updatePayment = async (id, action) => {
        setActionLoading(id);

        try {
            await API.patch(
                `/recurring-payments/${id}/${action}`
            );

            await fetchPayments();

        } catch (error) {
            alert(
                error.response?.data?.detail ||
                "Unable to update payment"
            );
        } finally {
            setActionLoading(null);
        }
    };

    // CANCEL PAYMENT

    const cancelPayment = async (id) => {
        if (!window.confirm(
            "Are you sure you want to permanently cancel this payment?"
        )) {
            return;
        }

        setActionLoading(id);

        try {
            await API.delete(`/recurring-payments/${id}`);

            await fetchPayments();

            alert("Recurring payment cancelled successfully!");

        } catch (error) {
            alert(
                error.response?.data?.detail ||
                "Unable to cancel payment"
            );
        } finally {
            setActionLoading(null);
        }
    };

    // PROCESS DUE PAYMENT

    const processPayment = async (payment) => {
        const pin = window.prompt(
            `Enter your transaction PIN to process ₹${Number(
                payment.amount
            ).toFixed(2)}`
        );

        if (pin === null) return;

        if (!/^\d{4,6}$/.test(pin)) {
            alert("Enter a valid 4 to 6 digit PIN.");
            return;
        }

        setActionLoading(payment.id);

        try {
            const response = await API.post(
                `/recurring-payments/${payment.id}/process`,
                { pin }
            );

            const result = response.data;

            if (result.status === "SUCCESS") {
                alert("Recurring payment processed successfully!");
            } else {
                alert(
                    result.message ||
                    result.failure_reason ||
                    `Payment status: ${result.status}`
                );
            }

            await fetchPayments();
            await fetchHistory();

        } catch (error) {
            const detail = error.response?.data?.detail;

            alert(
                typeof detail === "string"
                    ? detail
                    : detail?.message || "Unable to process payment"
            );
        } finally {
            setActionLoading(null);
        }
    };

    // DATE FORMAT

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-IN");
    };

    return (
        <div className="recurring-page">

            {/* HEADER */}

            <div className="recurring-header">
                <div>
                    <h1>Recurring Payments</h1>
                    <p>
                        Manage your scheduled payments in one place.
                    </p>
                </div>
            </div>

            {/* SUMMARY CARDS */}

            <div className="recurring-stats">

                <div className="recurring-stat-card">
                    <div className="stat-icon">↻</div>
                    <div>
                        <p>Total Schedules</p>
                        <h2>{payments.length}</h2>
                    </div>
                </div>

                <div className="recurring-stat-card">
                    <div className="stat-icon">✓</div>
                    <div>
                        <p>Active Payments</p>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="recurring-stat-card">
                    <div className="stat-icon">Ⅱ</div>
                    <div>
                        <p>Paused Payments</p>
                        <h2>{pausedCount}</h2>
                    </div>
                </div>

                <div className="recurring-stat-card">
                    <div className="stat-icon">₹</div>
                    <div>
                        <p>Total Scheduled Amount</p>
                        <h2>
                            ₹{totalAmount.toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            })}
                        </h2>
                    </div>
                </div>

            </div>

            {/* CREATE PAYMENT FORM */}

            <div className="recurring-form-card">

                <div className="recurring-section-heading">
                    <div>
                        <h2>Create New Schedule</h2>
                        <p>Set up a payment for a future date.</p>
                    </div>

                    <span className="recurring-heading-icon">＋</span>
                </div>

                <form onSubmit={createPayment}>

                    <div className="recurring-form-grid">

                        <div className="recurring-field">
                            <label>Receiver</label>

                            <select
                                name="receiver_email"
                                value={form.receiver_email}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select receiver</option>

                                {contacts.map(contact => (
                                    <option
                                        key={contact.id}
                                        value={contact.contact_email}
                                    >
                                        {contact.contact_name}
                                    </option>
                                ))}
                            </select>

                            {contacts.length === 0 && (
                                <small>
                                    Add a contact before scheduling a payment.
                                </small>
                            )}
                        </div>

                        <div className="recurring-field">
                            <label>Amount (₹)</label>

                            <input
                                type="number"
                                name="amount"
                                placeholder="Enter amount"
                                min="0.01"
                                step="0.01"
                                value={form.amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="recurring-field">
                            <label>Payment Frequency</label>

                            <select
                                name="frequency"
                                value={form.frequency}
                                onChange={handleChange}
                            >
                                <option value="DAILY">Daily</option>
                                <option value="WEEKLY">Weekly</option>
                                <option value="MONTHLY">Monthly</option>
                            </select>
                        </div>

                        <div className="recurring-field">
                            <label>First Payment Date</label>

                            <input
                                type="datetime-local"
                                name="next_payment_date"
                                value={form.next_payment_date}
                                onChange={handleChange}
                                min={new Date(
                                    Date.now() -
                                    new Date().getTimezoneOffset() * 60000
                                ).toISOString().slice(0, 16)}
                                required
                            />
                        </div>

                        <div className="recurring-field recurring-full-width">
                            <label>Description</label>

                            <input
                                type="text"
                                name="description"
                                placeholder="e.g. Monthly rent, subscription..."
                                maxLength="100"
                                value={form.description}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="recurring-field recurring-full-width">
                            <label>Transaction PIN</label>

                            <input
                                type="password"
                                name="pin"
                                placeholder="Enter your transaction PIN"
                                value={form.pin}
                                onChange={handleChange}
                                inputMode="numeric"
                                pattern="[0-9]{4,6}"
                                minLength="4"
                                maxLength="6"
                                autoComplete="off"
                                required
                            />

                            <small>
                                Verify your identity to authorize this schedule.
                            </small>
                        </div>

                    </div>

                    <button
                        type="submit"
                        className="schedule-payment-btn"
                        disabled={submitting || contacts.length === 0}
                    >
                        {submitting
                            ? "Scheduling..."
                            : "＋ Schedule Payment"}
                    </button>

                </form>

            </div>

            {/* SCHEDULED PAYMENTS */}

            <div className="recurring-list">

                <div className="recurring-section-heading">
                    <div>
                        <h2>Your Scheduled Payments</h2>
                        <p>
                            View and manage your payment schedules.
                        </p>
                    </div>

                    <span className="recurring-count">
                        {payments.length} Schedules
                    </span>
                </div>

                {loading ? (

                    <div className="recurring-empty">
                        Loading your payments...
                    </div>

                ) : payments.length === 0 ? (

                    <div className="recurring-empty">
                        <div className="empty-icon">↻</div>
                        <h3>No scheduled payments yet</h3>
                        <p>
                            Create your first recurring payment
                            using the form above.
                        </p>
                    </div>

                ) : (

                    <div className="recurring-cards-grid">

                        {payments.map(payment => {

                            const isDue =
                                new Date(payment.next_payment_date).getTime()
                                <= Date.now();

                            return (
                                <div
                                    className="recurring-card"
                                    key={payment.id}
                                >

                                    <div className="recurring-card-top">

                                        <div className="recurring-payment-icon">
                                            ₹
                                        </div>

                                        <span className={
                                            payment.is_active
                                                ? "recurring-status active"
                                                : "recurring-status paused"
                                        }>
                                            {payment.is_active
                                                ? "● Active"
                                                : "● Paused"}
                                        </span>

                                    </div>

                                    <h3>
                                        ₹{Number(payment.amount).toLocaleString(
                                            "en-IN",
                                            {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2
                                            }
                                        )}
                                    </h3>

                                    <p className="recurring-frequency">
                                        {payment.frequency} PAYMENT
                                    </p>

                                    <div className="recurring-payment-details">

                                        <p>
                                            <span>Description</span>
                                            <strong>
                                                {payment.description || "Not specified"}
                                            </strong>
                                        </p>

                                        <p>
                                            <span>Next Payment</span>
                                            <strong>
                                                {formatDate(
                                                    payment.next_payment_date
                                                )}
                                            </strong>
                                        </p>

                                    </div>

                                    {/* PROCESS NOW */}

                                    {payment.is_active && isDue && (
                                        <button
                                            className="process-payment-btn"
                                            disabled={
                                                actionLoading === payment.id
                                            }
                                            onClick={() =>
                                                processPayment(payment)
                                            }
                                        >
                                            {actionLoading === payment.id
                                                ? "Processing..."
                                                : "Process Now"}
                                        </button>
                                    )}

                                    <div className="recurring-actions">

                                        {payment.is_active ? (

                                            <button
                                                className="pause-btn"
                                                disabled={
                                                    actionLoading === payment.id
                                                }
                                                onClick={() =>
                                                    updatePayment(
                                                        payment.id,
                                                        "pause"
                                                    )
                                                }
                                            >
                                                Pause
                                            </button>

                                        ) : (

                                            <button
                                                className="resume-btn"
                                                disabled={
                                                    actionLoading === payment.id
                                                }
                                                onClick={() =>
                                                    updatePayment(
                                                        payment.id,
                                                        "resume"
                                                    )
                                                }
                                            >
                                                Resume
                                            </button>

                                        )}

                                        <button
                                            className="cancel-btn"
                                            disabled={
                                                actionLoading === payment.id
                                            }
                                            onClick={() =>
                                                cancelPayment(payment.id)
                                            }
                                        >
                                            Cancel
                                        </button>

                                    </div>

                                </div>
                            );
                        })}

                    </div>

                )}

            </div>

            {/* RECURRING PAYMENT HISTORY */}

            <div className="recurring-history">

                <div className="recurring-section-heading">
                    <div>
                        <h2>Payment History</h2>
                        <p>
                            Track previously processed recurring payments.
                        </p>
                    </div>

                    <button
                        className="history-refresh-btn"
                        onClick={fetchHistory}
                        disabled={historyLoading}
                    >
                        {historyLoading ? "Refreshing..." : "↻ Refresh"}
                    </button>
                </div>

                {historyLoading ? (

                    <div className="recurring-empty">
                        Loading payment history...
                    </div>

                ) : history.length === 0 ? (

                    <div className="recurring-empty">
                        <h3>No payment history yet</h3>
                        <p>
                            Processed recurring payments will appear here.
                        </p>
                    </div>

                ) : (

                    <div className="recurring-history-table-wrapper">

                        <table className="recurring-history-table">

                            <thead>
                                <tr>
                                    <th>Payment ID</th>
                                    <th>Amount</th>
                                    <th>Scheduled For</th>
                                    <th>Processed At</th>
                                    <th>Status</th>
                                    <th>Transaction ID</th>
                                </tr>
                            </thead>

                            <tbody>

                                {history.map((item, index) => (

                                    <tr key={item.id || index}>

                                        <td>
                                            {item.recurring_payment_id ?? "-"}
                                        </td>

                                        <td>
                                            ₹{Number(item.amount).toLocaleString(
                                                "en-IN",
                                                {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2
                                                }
                                            )}
                                        </td>

                                        <td>
                                            {formatDate(item.scheduled_for)}
                                        </td>

                                        <td>
                                            {formatDate(item.processed_at)}
                                        </td>

                                        <td>
                                            <span className={
                                                `history-status ${String(
                                                    item.status
                                                ).toLowerCase()}`
                                            }>
                                                {item.status}
                                            </span>
                                        </td>

                                        <td>
                                            {item.transaction_id || "-"}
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

export default RecurringPayments;