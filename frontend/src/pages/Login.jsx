
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    // Handle user login
    const handleLogin = async (event) => {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_BASE_URL || ""}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({ email, password })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Login failed.");
            }

            navigate("/dashboard");

        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">

            <style>{`
                * {
                    box-sizing: border-box;
                }

                .login-page {
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 30px 18px;
                    height: auto;
                    overflow-y: visible;
                    background:
                        radial-gradient(circle at 15% 20%, #253b70 0%, transparent 35%),
                        radial-gradient(circle at 85% 80%, #45266b 0%, transparent 35%),
                        #080d1b;
                    font-family: Inter, Arial, sans-serif;
                    color: white;
                    overflow: hidden;
                    position: relative;
                }

                .login-glow {
                    position: absolute;
                    width: 350px;
                    height: 350px;
                    background: #6366f1;
                    filter: blur(150px);
                    opacity: 0.18;
                    border-radius: 50%;
                    top: -100px;
                    right: -100px;
                }

                .login-wrapper {
                    width: 100%;
                    max-width: 950px;
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    background: rgba(255, 255, 255, 0.045);
                    border: 1px solid rgba(255, 255, 255, 0.12);
                    border-radius: 25px;
                    overflow: hidden;
                    backdrop-filter: blur(20px);
                    box-shadow: 0 25px 80px rgba(0, 0, 0, 0.4);
                    position: relative;
                    z-index: 1;
                }

                .login-brand {
                    padding: 42px 40px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    gap: 35px;
                    background: linear-gradient(
                        145deg,
                        rgba(99, 102, 241, 0.22),
                        rgba(20, 30, 60, 0.3)
                    );
                }

                .brand-logo {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 22px;
                    font-weight: 700;
                    letter-spacing: 0.5px;
                }

                .brand-icon {
                    width: 43px;
                    height: 43px;
                    border-radius: 13px;
                    display: grid;
                    place-items: center;
                    background: linear-gradient(135deg, #818cf8, #6366f1);
                    font-size: 23px;
                }

                .brand-content h1 {
                    font-size: clamp(28px, 2.5vw, 30px);
                    line-height: 1.2;
                    margin-bottom: 16px;
                    letter-spacing: -0.8px;
                }

                .brand-content h1 span {
                    color: #a5b4fc;
                }

                .brand-content p {
                    color: #b6c0d7;
                    font-size: 15px;
                    line-height: 1.8;
                    max-width: 390px;
                }

                .brand-footer {
                    color: #8794b0;
                    font-size: 12px;
                    margin-top: auto;

                }

                .login-form-section {
                    padding: 42px 40px;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                }

                .login-heading {
                    margin-bottom: 22px;
                }

                .login-heading h2 {
                    font-size: 30px;
                    margin: 0 0 10px;
                    letter-spacing: -0.8px;
                }

                .login-heading p {
                    color: #9ca9c2;
                    font-size: 14px;
                }

                .login-input-group {
                    margin-bottom: 16px;
                }

                .login-input-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 600;
                    margin-bottom: 9px;
                    color: #dbe2f0;
                }

                .login-input {
                    width: 100%;
                    height: 47px;
                    border-radius: 11px;
                    border: 1px solid #303b55;
                    background: rgba(9, 15, 31, 0.7);
                    color: white;
                    outline: none;
                    padding: 0 15px;
                    font-size: 14px;
                    transition: 0.25s;
                }

                .login-input::placeholder {
                    color: #68758f;
                }

                .login-input:focus {
                    border-color: #818cf8;
                    box-shadow: 0 0 0 3px rgba(129, 140, 248, 0.13);
                }

                .password-wrapper {
                    position: relative;
                }

                .password-wrapper .login-input {
                    padding-right: 75px;
                }

                .password-toggle {
                    position: absolute;
                    right: 13px;
                    top: 50%;
                    transform: translateY(-50%);
                    border: none;
                    background: transparent;
                    color: #a5b4fc;
                    cursor: pointer;
                    font-size: 12px;
                    font-weight: 600;
                }

                .login-error {
                    background: rgba(239, 68, 68, 0.12);
                    border: 1px solid rgba(239, 68, 68, 0.35);
                    color: #fca5a5;
                    padding: 11px 13px;
                    border-radius: 9px;
                    font-size: 13px;
                    margin-bottom: 18px;
                }

                .login-button {
                    width: 100%;
                    height: 48px;
                    border: none;
                    border-radius: 11px;
                    background: linear-gradient(100deg, #6366f1, #8b5cf6);
                    color: white;
                    font-size: 15px;
                    font-weight: 700;
                    cursor: pointer;
                    margin-top: 7px;
                    transition: 0.25s;
                    box-shadow: 0 8px 25px rgba(99, 102, 241, 0.25);
                }

                .login-button:hover:not(:disabled) {
                    transform: translateY(-2px);
                    box-shadow: 0 12px 30px rgba(99, 102, 241, 0.4);
                }

                .login-button:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }

                .login-security {
                    text-align: center;
                    color: #8290aa;
                    font-size: 12px;
                    margin-top: 16px;
                }

                /* Signup navigation link */
                .login-signup-link {
                    text-align: center;
                    color: #9ca9c2;
                    font-size: 13px;
                    margin-top: 16px;
                }

                .login-signup-link a {
                    color: #a5b4fc;
                    font-weight: 700;
                    text-decoration: none;
                }

                .login-signup-link a:hover {
                    text-decoration: underline;
                }

                @media (max-width: 750px) {
                    .login-wrapper {
                        max-width: 480px;
                        grid-template-columns: 1fr;
                    }

                    .login-brand {
                        padding: 30px;
                        gap: 38px;
                    }

                    .brand-content h1 {
                        font-size: 30px;
                    }

                    .brand-footer {
                        display: none;
                    }

                    .login-form-section {
                        padding: 35px 30px 40px;
                    }
                }

                @media (max-width: 350px) {
                    .login-form-section,
                    .login-brand {
                        padding-left: 22px;
                        padding-right: 22px;
                    }
                }
            `}</style>

            <div className="login-glow"></div>
            <div className="login-wrapper">

                {/* LEFT BRANDING SECTION */}
                <div className="login-brand">

                    <div className="brand-logo">
                        <div className="brand-icon">✦</div>
                        <span>RAG INTELLIGENCE</span>
                    </div>

                    <div className="brand-content">
                        <h1>
                            Your Knowledge.
                            <br />
                            <span>One Intelligent</span>
                            <br />
                            Assistant.
                        </h1>

                        <p>
                            Connect with your documents, discover insights,
                            and get intelligent answers through your
                            personal AI-powered knowledge assistant.
                        </p>
                    </div>

                    <div className="brand-footer">
                        © 2026 RAG Intelligence. All rights reserved.
                    </div>

                </div>

                {/* RIGHT LOGIN SECTION */}
                <div className="login-form-section">

                    <div className="login-heading">
                        <h2>Welcome Back 👋</h2>
                        <p>Enter your credentials to access your account.</p>
                    </div>

                    <form onSubmit={handleLogin}>

                        <div className="login-input-group">
                            <label htmlFor="email">Email Address</label>

                            <input
                                id="email"
                                className="login-input"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="login-input-group">
                            <label htmlFor="password">Password</label>

                            <div className="password-wrapper">
                                <input
                                    id="password"
                                    className="login-input"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? "HIDE" : "SHOW"}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="login-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Sign In →"}
                        </button>

                    </form>

                    {/* Signup navigation */}
                    <div className="login-signup-link">
                        Don't have an account?{" "}
                        <Link to="/signup">Create Account</Link>
                    </div>

                    <div className="login-security">
                        🔒 Secure authentication · Your data stays protected
                    </div>

                </div>

            </div>
        </div>
    );
}

export default Login;
