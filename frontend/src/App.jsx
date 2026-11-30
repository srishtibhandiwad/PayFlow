import { useState, useCallback, useEffect } from "react";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Wallet from "./pages/Wallet";
import Transactions from "./pages/Transactions";
import Fraud from "./pages/Fraud";
import Profile from "./pages/Profile";
import Contacts from "./pages/Contacts";
import Notifications from "./pages/Notifications";
import Budgets from "./pages/Budgets";
import RecurringPayments from "./pages/RecurringPayments";

import API from "./services/api";

import "./App.css";

function App() {
    const [loggedIn, setLoggedIn] = useState(
        !!localStorage.getItem("access_token")
    );

    const [page, setPage] = useState("dashboard");
    const [unreadCount, setUnreadCount] = useState(0);

    const handleLogin = () => {
        setLoggedIn(true);
        setPage("dashboard");
    };

    const handleLogout = useCallback(() => {
        localStorage.removeItem("access_token");
        setLoggedIn(false);
        setPage("dashboard");
        setUnreadCount(0);
    }, []);

    const fetchUnreadCount = useCallback(async () => {
        try {
            const response = await API.get("/notifications/unread-count");
            setUnreadCount(response.data.unread_count);
        } catch (error) {
            console.error("Unable to fetch notification count");
        }
    }, []);

    useEffect(() => {
        if (!loggedIn) return;

        fetchUnreadCount();

        const interval = setInterval(fetchUnreadCount, 15000);

        return () => clearInterval(interval);
    }, [loggedIn, fetchUnreadCount]);

    useEffect(() => {
        if (page === "notifications") {
            fetchUnreadCount();
        }
    }, [page, fetchUnreadCount]);

    if (!loggedIn) {
        return <Login onLogin={handleLogin} />;
    }

    const navigation = [
        { id: "dashboard", label: "Dashboard" },
        { id: "wallet", label: "Wallet" },
        { id: "transactions", label: "Transactions" },
        { id: "budgets", label: "Budget Management" },
        { id: "recurring", label: "Recurring Payments" },
        { id: "contacts", label: "Contacts" },
        { id: "fraud", label: "Fraud Monitoring" },
        { id: "profile", label: "My Profile" }
    ];

    return (
        <div className="app-container">

            <nav className="app-navbar">

                <h2 className="app-logo">PayFlow.</h2>

                {navigation.map((item) => (
                    <button
                        key={item.id}
                        className={`nav-button ${
                            page === item.id ? "active" : ""
                        }`}
                        onClick={() => setPage(item.id)}
                    >
                        {item.label}
                    </button>
                ))}

                <button
                    className={`nav-button notification-nav-button ${
                        page === "notifications" ? "active" : ""
                    }`}
                    onClick={() => setPage("notifications")}
                >
                    🔔 Notifications

                    {unreadCount > 0 && (
                        <span className="notification-badge">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </button>

                <button
                    className="nav-button logout-button"
                    onClick={handleLogout}
                >
                    Logout
                </button>

            </nav>

            <main>

                {page === "dashboard" && (
                    <Dashboard onLogout={handleLogout} />
                )}

                {page === "wallet" && <Wallet />}

                {page === "transactions" && <Transactions />}

                {page === "budgets" && <Budgets />}

                {page === "recurring" && <RecurringPayments />}

                {page === "contacts" && <Contacts />}

                {page === "fraud" && <Fraud />}

                {page === "profile" && <Profile />}

                {page === "notifications" && <Notifications />}

            </main>

        </div>
    );
}

export default App;