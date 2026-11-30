import { useEffect, useState } from "react";
import API from "../services/api";
import "./Notifications.css";

function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchNotifications = async () => {
        try {
            const response = await API.get("/notifications/");
            setNotifications(response.data);
            setError("");
        } catch (err) {
            setError("Unable to load notifications.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const markAsRead = async (id) => {
        try {
            await API.patch(`/notifications/${id}/read`);
            fetchNotifications();
        } catch (err) {
            setError("Unable to update notification.");
        }
    };

    const markAllAsRead = async () => {
        try {
            await API.patch("/notifications/read-all");
            fetchNotifications();
        } catch (err) {
            setError("Unable to update notifications.");
        }
    };

    const deleteNotification = async (id) => {
        try {
            await API.delete(`/notifications/${id}`);
            fetchNotifications();
        } catch (err) {
            setError("Unable to delete notification.");
        }
    };

    const unreadCount = notifications.filter(
        (notification) => !notification.is_read
    ).length;

    const getIcon = (type) => {
        switch (type) {
            case "PAYMENT_SUCCESS":
                return "💸";
            case "PAYMENT_RECEIVED":
                return "💰";
            case "FRAUD_BLOCKED":
                return "🚨";
            case "FRAUD_REVIEW":
                return "⚠️";
            default:
                return "🔔";
        }
    };

    if (loading) {
        return <div className="notifications-loading">Loading notifications...</div>;
    }

    return (
        <div className="notifications-page">

            <div className="notifications-header">
                <div>
                    <h1>Notifications 🔔</h1>
                    <p>Stay updated with your PayFlow activity.</p>
                </div>

                {unreadCount > 0 && (
                    <button
                        className="mark-all-btn"
                        onClick={markAllAsRead}
                    >
                        Mark all as read
                    </button>
                )}
            </div>

            <div className="notification-summary">
                <div>
                    <h2>{notifications.length}</h2>
                    <p>Total Notifications</p>
                </div>

                <div>
                    <h2>{unreadCount}</h2>
                    <p>Unread Notifications</p>
                </div>
            </div>

            {error && (
                <p className="notification-error">{error}</p>
            )}

            <div className="notification-list">

                {notifications.length === 0 ? (
                    <div className="notification-empty">
                        <span>🔔</span>
                        <h3>No notifications yet</h3>
                        <p>Your payment updates will appear here.</p>
                    </div>
                ) : (
                    notifications.map((notification) => (
                        <div
                            key={notification.id}
                            className={`notification-card ${
                                notification.is_read ? "read" : "unread"
                            }`}
                        >
                            <div className="notification-icon">
                                {getIcon(notification.notification_type)}
                            </div>

                            <div className="notification-content">
                                <h3>{notification.title}</h3>

                                <p>{notification.message}</p>

                                <small>
                                    {new Date(
                                        notification.created_at
                                    ).toLocaleString()}
                                </small>
                            </div>

                            <div className="notification-actions">

                                {!notification.is_read && (
                                    <button
                                        onClick={() => markAsRead(notification.id)}
                                        className="read-btn"
                                    >
                                        Mark read
                                    </button>
                                )}

                                <button
                                    onClick={() =>
                                        deleteNotification(notification.id)
                                    }
                                    className="delete-notification-btn"
                                >
                                    Delete
                                </button>

                            </div>
                        </div>
                    ))
                )}

            </div>
        </div>
    );
}

export default Notifications;