import { useEffect, useState } from "react";
import API from "../services/api";
import "./Profile.css";

function Profile() {
    const [profile, setProfile] = useState(null);
    const [fullName, setFullName] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const response = await API.get("/users/me");

            setProfile(response.data);
            setFullName(response.data.full_name);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load profile."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (fullName.trim().length < 2) {
            setError("Name must contain at least 2 characters.");
            return;
        }

        try {
            setSaving(true);

            const response = await API.patch("/users/me", {
                full_name: fullName.trim()
            });

            setProfile(response.data);
            setFullName(response.data.full_name);
            setMessage("Profile updated successfully!");
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to update profile."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="profile-loading">Loading profile...</div>;
    }

    if (!profile && error) {
        return <div className="profile-error">{error}</div>;
    }

    return (
        <div className="profile-page">

            <div className="profile-heading">
                <h1>My Profile</h1>
                <p>Manage your personal information and account details.</p>
            </div>

            <div className="profile-container">

                <div className="profile-avatar">
                    {profile.full_name.charAt(0).toUpperCase()}
                </div>

                <h2>{profile.full_name}</h2>
                <p className="profile-email">{profile.email}</p>

                <form onSubmit={handleUpdate}>

                    <div className="profile-form-group">
                        <label>Full Name</label>

                        <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Enter your full name"
                            maxLength={100}
                            required
                        />
                    </div>

                    <div className="profile-form-group">
                        <label>Email Address</label>

                        <input
                            type="email"
                            value={profile.email}
                            disabled
                        />
                    </div>

                    <div className="profile-form-group">
                        <label>Account ID</label>

                        <input
                            type="text"
                            value={profile.id}
                            disabled
                        />
                    </div>

                    <div className="profile-form-group">
                        <label>Account Created</label>

                        <input
                            type="text"
                            value={
                                profile.created_at
                                    ? new Date(profile.created_at).toLocaleDateString("en-IN")
                                    : "Not available"
                            }
                            disabled
                        />
                    </div>

                    {message && (
                        <div className="profile-success">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="profile-error">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="profile-save-button"
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Save Changes"}
                    </button>

                </form>

            </div>

        </div>
    );
}

export default Profile;