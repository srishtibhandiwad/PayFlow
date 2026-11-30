import { useEffect, useState } from "react";
import API from "../services/api";
import "./Wallet.css";

function Wallet() {
    const [balance, setBalance] = useState(0);

    const [addAmount, setAddAmount] = useState("");
    const [receiverEmail, setReceiverEmail] = useState("");
    const [sendAmount, setSendAmount] = useState("");
    const [paymentPin, setPaymentPin] = useState("");

    // Spending category
    const [category, setCategory] = useState("Other");

    const [pinSet, setPinSet] = useState(false);
    const [pinLocked, setPinLocked] = useState(false);

    const [newPin, setNewPin] = useState("");
    const [confirmPin, setConfirmPin] = useState("");
    const [currentPin, setCurrentPin] = useState("");
    const [changeNewPin, setChangeNewPin] = useState("");

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const categories = [
        "Food",
        "Shopping",
        "Bills",
        "Travel",
        "Entertainment",
        "Other"
    ];

    const getErrorMessage = (err) => {
        const detail = err.response?.data?.detail;

        if (typeof detail === "string") return detail;
        if (detail?.message) return detail.message;

        return "Something went wrong. Please try again.";
    };

    const fetchBalance = async () => {
        try {
            const response = await API.get("/wallet/balance");
            setBalance(Number(response.data.balance || 0));
        } catch (err) {
            setError("Unable to load wallet balance.");
        }
    };

    const fetchPinStatus = async () => {
        try {
            const response = await API.get("/pins/status");

            setPinSet(response.data.pin_set);
            setPinLocked(response.data.locked);
        } catch (err) {
            setError("Unable to check transaction PIN status.");
        }
    };

    useEffect(() => {
        fetchBalance();
        fetchPinStatus();
    }, []);

    // ADD FUNDS
    const handleAddFunds = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!addAmount || Number(addAmount) <= 0) {
            setError("Enter a valid amount.");
            return;
        }

        try {
            setLoading(true);

            await API.post("/wallet/add-funds", {
                amount: Number(addAmount)
            });

            setMessage("Money added successfully!");
            setAddAmount("");

            await fetchBalance();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    // SEND MONEY
    const handleSendMoney = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!receiverEmail || !sendAmount || Number(sendAmount) <= 0) {
            setError("Enter a valid receiver email and amount.");
            return;
        }

        if (!/^\d{6}$/.test(paymentPin)) {
            setError("Enter your six-digit transaction PIN.");
            return;
        }

        try {
            setLoading(true);

            await API.post("/transactions/send", {
                receiver_email: receiverEmail,
                amount: Number(sendAmount),
                category: category,
                pin: paymentPin
            });

            setMessage("Payment processed successfully!");

            setReceiverEmail("");
            setSendAmount("");
            setPaymentPin("");
            setCategory("Other");

            await fetchBalance();
        } catch (err) {
            setError(getErrorMessage(err));
            await fetchPinStatus();
        } finally {
            setLoading(false);
        }
    };

    // SET UP PIN
    const handleSetupPin = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!/^\d{6}$/.test(newPin)) {
            setError("PIN must contain exactly six digits.");
            return;
        }

        if (newPin !== confirmPin) {
            setError("PINs do not match.");
            return;
        }

        try {
            setLoading(true);

            await API.post("/pins/setup", {
                pin: newPin
            });

            setMessage("Transaction PIN created successfully!");

            setNewPin("");
            setConfirmPin("");

            await fetchPinStatus();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    // CHANGE PIN
    const handleChangePin = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!/^\d{6}$/.test(currentPin)) {
            setError("Enter your current six-digit PIN.");
            return;
        }

        if (!/^\d{6}$/.test(changeNewPin)) {
            setError("New PIN must contain six digits.");
            return;
        }

        if (currentPin === changeNewPin) {
            setError("New PIN must be different from current PIN.");
            return;
        }

        try {
            setLoading(true);

            await API.post("/pins/change", {
                current_pin: currentPin,
                new_pin: changeNewPin
            });

            setMessage("Transaction PIN changed successfully!");

            setCurrentPin("");
            setChangeNewPin("");

            await fetchPinStatus();
        } catch (err) {
            setError(getErrorMessage(err));
            await fetchPinStatus();
        } finally {
            setLoading(false);
        }
    };

    const formatBalance = (amount) =>
        Number(amount).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    return (
        <div className="wallet-page">

            <div className="wallet-heading">
                <div>
                    <h1>My Wallet</h1>
                    <p>Manage your money with PayFlow.</p>
                </div>
            </div>

            <div className="wallet-balance-card">
                <div>
                    <p>Available Wallet Balance</p>
                    <h1>₹{formatBalance(balance)}</h1>
                    <span>Simulated balance · PayFlow</span>
                </div>

                <div className="wallet-icon">
                    ₹
                </div>
            </div>

            <div className="wallet-container">

                {/* ADD MONEY */}

                <div className="wallet-card">

                    <div className="wallet-card-icon add-icon">
                        +
                    </div>

                    <h2>Add Money</h2>

                    <p className="wallet-description">
                        Add simulated funds to your wallet.
                    </p>

                    <form onSubmit={handleAddFunds}>

                        <label>Amount</label>

                        <div className="amount-input">
                            <span>₹</span>

                            <input
                                type="number"
                                placeholder="Enter amount"
                                value={addAmount}
                                onChange={(e) => setAddAmount(e.target.value)}
                                min="0.01"
                                max="100000"
                                step="0.01"
                                required
                            />
                        </div>

                        <button type="submit" disabled={loading}>
                            {loading ? "Processing..." : "Add Funds"}
                        </button>

                    </form>
                </div>

                {/* SEND MONEY */}

                <div className="wallet-card">

                    <div className="wallet-card-icon send-icon">
                        ↗
                    </div>

                    <h2>Send Money</h2>

                    <p className="wallet-description">
                        Transfer money securely to another PayFlow user.
                    </p>

                    <form onSubmit={handleSendMoney}>

                        <label>Receiver Email</label>

                        <input
                            type="email"
                            placeholder="Enter receiver email"
                            value={receiverEmail}
                            onChange={(e) => setReceiverEmail(e.target.value)}
                            required
                        />

                        <label>Amount</label>

                        <div className="amount-input">
                            <span>₹</span>

                            <input
                                type="number"
                                placeholder="Enter amount"
                                value={sendAmount}
                                onChange={(e) => setSendAmount(e.target.value)}
                                min="0.01"
                                max="100000"
                                step="0.01"
                                required
                            />
                        </div>

                        {/* TRANSACTION CATEGORY */}

                        <label>Transaction Category</label>

                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            required
                        >
                            {categories.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>

                        <label>Transaction PIN</label>

                        <input
                            type="password"
                            placeholder="Enter 6-digit PIN"
                            value={paymentPin}
                            onChange={(e) =>
                                setPaymentPin(
                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                )
                            }
                            inputMode="numeric"
                            maxLength="6"
                            autoComplete="new-password"
                            required
                        />

                        <button
                            type="submit"
                            disabled={loading || !pinSet || pinLocked}
                        >
                            {loading ? "Processing..." : "Send Money"}
                        </button>

                        {!pinSet && (
                            <p className="wallet-description">
                                Set up your transaction PIN below before sending money.
                            </p>
                        )}

                        {pinLocked && (
                            <p className="wallet-description">
                                Your PIN is temporarily locked. Please try again later.
                            </p>
                        )}

                    </form>
                </div>

            </div>

            {/* TRANSACTION PIN SECURITY */}

            <div className="wallet-card" style={{ marginTop: "25px" }}>

                <h2>🔐 Transaction PIN Security</h2>

                <p className="wallet-description">
                    Your transaction PIN adds an extra security check before payments.
                </p>

                {!pinSet ? (

                    <form onSubmit={handleSetupPin}>

                        <h3>Create Transaction PIN</h3>

                        <label>New PIN</label>

                        <input
                            type="password"
                            placeholder="Enter 6-digit PIN"
                            value={newPin}
                            onChange={(e) =>
                                setNewPin(
                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                )
                            }
                            maxLength="6"
                            inputMode="numeric"
                            autoComplete="new-password"
                            required
                        />

                        <label>Confirm PIN</label>

                        <input
                            type="password"
                            placeholder="Confirm your PIN"
                            value={confirmPin}
                            onChange={(e) =>
                                setConfirmPin(
                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                )
                            }
                            maxLength="6"
                            inputMode="numeric"
                            autoComplete="new-password"
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading ? "Setting up..." : "Create PIN"}
                        </button>

                    </form>

                ) : (

                    <>

                        <p>
                            <strong>PIN Status:</strong>{" "}
                            {pinLocked ? "Temporarily Locked" : "Active ✓"}
                        </p>

                        <form onSubmit={handleChangePin}>

                            <h3>Change Transaction PIN</h3>

                            <label>Current PIN</label>

                            <input
                                type="password"
                                placeholder="Enter current PIN"
                                value={currentPin}
                                onChange={(e) =>
                                    setCurrentPin(
                                        e.target.value.replace(/\D/g, "").slice(0, 6)
                                    )
                                }
                                maxLength="6"
                                inputMode="numeric"
                                autoComplete="new-password"
                                required
                            />

                            <label>New PIN</label>

                            <input
                                type="password"
                                placeholder="Enter new PIN"
                                value={changeNewPin}
                                onChange={(e) =>
                                    setChangeNewPin(
                                        e.target.value.replace(/\D/g, "").slice(0, 6)
                                    )
                                }
                                maxLength="6"
                                inputMode="numeric"
                                autoComplete="new-password"
                                required
                            />

                            <button
                                type="submit"
                                disabled={loading || pinLocked}
                            >
                                {loading ? "Updating..." : "Change PIN"}
                            </button>

                        </form>

                    </>

                )}

            </div>

            {message && (
                <div className="wallet-message">
                    ✓ {message}
                </div>
            )}

            {error && (
                <div className="wallet-error">
                    {error}
                </div>
            )}

            <p className="wallet-note">
                PayFlow is a simulated payment application.
                No real money is transferred.
            </p>

        </div>
    );
}

export default Wallet;