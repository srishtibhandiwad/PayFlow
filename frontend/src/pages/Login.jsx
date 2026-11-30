import { useState } from "react";
import API from "../services/api";
import "./Login.css";

function Login({ onLogin }) {
    const [isRegister, setIsRegister] = useState(false);

    const [form, setForm] = useState({
        full_name: "",
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setLoading(true);

        try {
            if (isRegister) {
                await API.post("/users/register", form);

                setMessage("Registration successful! Please login.");
                setIsRegister(false);

            } else {
                const loginData = new URLSearchParams();

                loginData.append("username", form.email);
                loginData.append("password", form.password);

                const response = await API.post(
                    "/users/login",
                    loginData,
                    {
                        headers: {
                            "Content-Type": "application/x-www-form-urlencoded"
                        }
                    }
                );

                localStorage.setItem(
                    "access_token",
                    response.data.access_token
                );

                onLogin();
            }

        } catch (error) {
            setMessage(
                error.response?.data?.detail ||
                "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">

            <div className="auth-box">

                <h1 className="auth-logo">PayFlow.</h1>

                <h2>
                    {isRegister ? "Create Account" : "Welcome Back"}
                </h2>

                <p className="auth-subtitle">
                    {isRegister
                        ? "Join PayFlow today"
                        : "Login to your digital wallet"}
                </p>

                <form onSubmit={handleSubmit}>

                    {isRegister && (
                        <input
                            type="text"
                            name="full_name"
                            placeholder="Full Name"
                            value={form.full_name}
                            onChange={handleChange}
                            required
                            minLength="2"
                        />
                    )}

                    <input
                        type="email"
                        name="email"
                        placeholder="Email Address"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder="Password"
                        value={form.password}
                        onChange={handleChange}
                        required
                        minLength="8"
                    />

                    <button type="submit" disabled={loading}>
                        {loading
                            ? "Please wait..."
                            : isRegister
                                ? "Register"
                                : "Login"}
                    </button>

                </form>

                {message && (
                    <p className="auth-message">{message}</p>
                )}

                <p className="switch-auth">
                    {isRegister
                        ? "Already have an account?"
                        : "Don't have an account?"}

                    <span onClick={() => {
                        setIsRegister(!isRegister);
                        setMessage("");
                    }}>
                        {isRegister ? " Login" : " Register"}
                    </span>
                </p>

            </div>

        </div>
    );
}

export default Login;