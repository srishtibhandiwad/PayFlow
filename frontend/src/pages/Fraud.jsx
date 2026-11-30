import { useEffect, useState } from "react";
import API from "../services/api";
import "./Fraud.css";

function Fraud() {
    const [fraudLogs, setFraudLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchFraudLogs = async () => {
            try {
                const response = await API.get("/fraud/history");
                setFraudLogs(response.data);
            } catch (err) {
                setError(
                    err.response?.data?.detail ||
                    "Unable to load fraud monitoring data."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchFraudLogs();
    }, []);

    const formatAmount = (amount) =>
        `₹${Number(amount).toLocaleString("en-IN", {
            minimumFractionDigits: 2
        })}`;

    const formatReasons = (reasons) => {
        if (Array.isArray(reasons)) {
            return reasons.length ? reasons.join(", ") : "No reasons provided";
        }

        if (typeof reasons === "string") {
            return reasons;
        }

        return "No reasons provided";
    };

    if (loading) {
        return <h2 className="fraud-loading">Loading fraud alerts...</h2>;
    }

    return (
        <div className="fraud-page">
            <h1>Fraud Monitoring</h1>
            <p>Monitor suspicious transactions and security alerts.</p>

            {error && <p className="fraud-error">{error}</p>}

            {!error && fraudLogs.length === 0 && (
                <div className="fraud-empty">
                    <h3>No fraud alerts found</h3>
                    <p>Your fraud monitoring records will appear here.</p>
                </div>
            )}

            {!error && fraudLogs.length > 0 && (
                <div className="fraud-table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Receiver</th>
                                <th>Amount</th>
                                <th>Risk Score</th>
                                <th>Decision</th>
                                <th>Reasons</th>
                                <th>Date</th>
                            </tr>
                        </thead>

                        <tbody>
                            {fraudLogs.map((log) => (
                                <tr key={log.id}>
                                    <td>{log.receiver_email || "-"}</td>

                                    <td>{formatAmount(log.amount)}</td>

                                    <td>
                                        <span className="risk-score">
                                            {log.risk_score}
                                        </span>
                                    </td>

                                    <td>
                                        <span className={`fraud-status ${String(log.decision).toLowerCase()}`}>
                                            {log.decision}
                                        </span>
                                    </td>

                                    <td className="fraud-reasons">
                                        {formatReasons(log.reasons)}
                                    </td>

                                    <td>
                                        {log.created_at
                                            ? new Date(log.created_at).toLocaleString("en-IN")
                                            : "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default Fraud;