import { useEffect, useState } from "react";
import API from "../services/api";
import "./Contacts.css";

function Contacts() {
    const [contacts, setContacts] = useState([]);
    const [search, setSearch] = useState("");

    const [contactName, setContactName] = useState("");
    const [contactEmail, setContactEmail] = useState("");

    const [selectedContact, setSelectedContact] = useState(null);
    const [amount, setAmount] = useState("");

    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        fetchContacts();
    }, []);

    const fetchContacts = async () => {
        try {
            const response = await API.get("/contacts/");
            setContacts(response.data);
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to load contacts."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleAddContact = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");

        try {
            await API.post("/contacts/", {
                contact_name: contactName.trim(),
                contact_email: contactEmail.trim()
            });

            setContactName("");
            setContactEmail("");
            setMessage("Contact added successfully!");

            fetchContacts();
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to add contact."
            );
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this contact?")) {
            return;
        }

        try {
            await API.delete(`/contacts/${id}`);
            setContacts((prev) => prev.filter((c) => c.id !== id));
            setMessage("Contact deleted successfully!");
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to delete contact."
            );
        }
    };

    const handleSendMoney = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");

        const numericAmount = Number(amount);

        if (!numericAmount || numericAmount <= 0) {
            setError("Enter a valid payment amount.");
            return;
        }

        try {
            await API.post("/transactions/send", {
                receiver_email: selectedContact.contact_email,
                amount: numericAmount
            });

            setMessage(`Payment sent to ${selectedContact.contact_name}!`);
            setSelectedContact(null);
            setAmount("");
        } catch (err) {
            setError(
                err.response?.data?.detail || "Payment could not be completed."
            );
        }
    };

    const filteredContacts = contacts.filter((contact) =>
        `${contact.contact_name} ${contact.contact_email}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    if (loading) {
        return <div className="contacts-loading">Loading contacts...</div>;
    }

    return (
        <div className="contacts-page">

            <div className="contacts-heading">
                <div>
                    <h1>Payment Contacts</h1>
                    <p>Manage your favourite people and send money easily.</p>
                </div>

                <div className="contacts-count">
                    {contacts.length} Saved Contacts
                </div>
            </div>

            {message && (
                <div className="contacts-success">{message}</div>
            )}

            {error && (
                <div className="contacts-error">{error}</div>
            )}

            <div className="contacts-layout">

                {/* Add Contact */}

                <div className="contact-form-card">
                    <h2>Add New Contact</h2>
                    <p>Save someone for faster payments.</p>

                    <form onSubmit={handleAddContact}>

                        <label>Contact Name</label>
                        <input
                            type="text"
                            placeholder="Enter full name"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            minLength={2}
                            maxLength={100}
                            required
                        />

                        <label>Email Address</label>
                        <input
                            type="email"
                            placeholder="Enter PayFlow email"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            required
                        />

                        <button type="submit" className="add-contact-btn">
                            + Add Contact
                        </button>

                    </form>
                </div>

                {/* Contact List */}

                <div className="contact-list-card">

                    <div className="contact-list-header">
                        <div>
                            <h2>Your Contacts</h2>
                            <p>Your saved PayFlow users.</p>
                        </div>

                        <input
                            type="text"
                            className="contact-search"
                            placeholder="Search contacts..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    {filteredContacts.length === 0 ? (
                        <div className="empty-contacts">
                            {contacts.length === 0
                                ? "No contacts saved yet. Add your first contact!"
                                : "No matching contacts found."}
                        </div>
                    ) : (

                        <div className="contacts-list">

                            {filteredContacts.map((contact) => (

                                <div className="contact-item" key={contact.id}>

                                    <div className="contact-avatar">
                                        {contact.contact_name
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>

                                    <div className="contact-info">
                                        <h3>{contact.contact_name}</h3>
                                        <p>{contact.contact_email}</p>
                                    </div>

                                    <div className="contact-actions">

                                        <button
                                            className="quick-send-btn"
                                            onClick={() => {
                                                setSelectedContact(contact);
                                                setAmount("");
                                                setError("");
                                                setMessage("");
                                            }}
                                        >
                                            Send
                                        </button>

                                        <button
                                            className="delete-contact-btn"
                                            onClick={() => handleDelete(contact.id)}
                                        >
                                            Delete
                                        </button>

                                    </div>

                                </div>

                            ))}

                        </div>
                    )}

                </div>

            </div>

            {/* Quick Send Modal */}

            {selectedContact && (

                <div className="send-modal-overlay">

                    <div className="send-modal">

                        <button
                            className="close-modal"
                            onClick={() => {
                                setSelectedContact(null);
                                setAmount("");
                            }}
                        >
                            ×
                        </button>

                        <h2>Send Money</h2>

                        <p>
                            Sending money to{" "}
                            <strong>{selectedContact.contact_name}</strong>
                        </p>

                        <form onSubmit={handleSendMoney}>

                            <label>Amount (₹)</label>

                            <input
                                type="number"
                                placeholder="Enter amount"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                min="0.01"
                                step="0.01"
                                required
                            />

                            <button type="submit" className="confirm-send-btn">
                                Confirm Payment
                            </button>

                        </form>

                        <small>
                            This is a simulated PayFlow transaction.
                        </small>

                    </div>

                </div>

            )}

        </div>
    );
}

export default Contacts;