
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Signup() {

    // Form input states
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    // Password visibility states
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Loading and error states
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    // Handle signup form submission
    const handleSignup = async (event) => {
        event.preventDefault();

        setError("");

        // Check whether passwords match
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        // Check password length
        if (password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        setLoading(true);

        try {
            // Connect to FastAPI signup endpoint
            const response = await fetch(
               `${import.meta.env.VITE_API_BASE_URL || ""}/api/auth/signup`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: name.trim(),
                        email: email.trim(),
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Account creation failed.");
            }

            // Redirect to login after successful signup
            navigate("/login");

        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="signup-page">

            <style>{`
                * {
                    box-sizing: border-box;
                }

                .signup-page {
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
                }

                .signup-wrapper {
                    width: 100%;
                    max-width: 900px;
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    background: rgba(255,255,255,0.045);
                    border: 1px solid rgba(255,255,255,0.12);
                    border-radius: 25px;
                    overflow: hidden;
                    backdrop-filter: blur(20px);
                    box-shadow: 0 25px 80px rgba(0,0,0,0.4);
                }

                .signup-brand {
                    padding: 35px 40px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    gap: 38px;
                    background: linear-gradient(
                        145deg,
                        rgba(99,102,241,0.22),
                        rgba(20,30,60,0.3)
                    );
                }

                .signup-logo {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 22px;
                    font-weight: 700;
                }

                .signup-logo-icon {
                    width: 43px;
                    height: 43px;
                    border-radius: 13px;
                    display: grid;
                    place-items: center;
                    background: linear-gradient(135deg,#818cf8,#6366f1);
                    font-size: 23px;
                }

                .signup-brand-content h1 {
                    font-size: clamp(28px, 2.5vw, 30px);
                    line-height: 1.2;
                    letter-spacing: -0.8px;
                    margin-bottom: 16px;
                }

                .signup-brand-content h1 span {
                    color: #a5b4fc;
                }

                .signup-brand-content p {
                    color: #b6c0d7;
                    font-size: 15px;
                    line-height: 1.8;
                    max-width: 390px;
                }

                .signup-footer {
                    color: #8794b0;
                    font-size: 12px;
                    margin-top: auto;
                }

                .signup-form-section {
                    padding: 35px 40px;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                }

                .signup-heading {
                    margin-bottom: 18px;
                }

                .signup-heading h2 {
                    font-size: 30px;
                    margin: 0 0 10px;
                    letter-spacing: -0.8px;
                }

                .signup-heading p {
                    color: #9ca9c2;
                    font-size: 14px;
                }

                .signup-input-group {
                    margin-bottom: 12px;
                }

                .signup-input-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 600;
                    margin-bottom: 8px;
                    color: #dbe2f0;
                }

                .signup-input {
                    width: 100%;
                    height: 46px;
                    border-radius: 11px;
                    border: 1px solid #303b55;
                    background: rgba(9,15,31,0.7);
                    color: white;
                    outline: none;
                    padding: 0 15px;
                    font-size: 14px;
                    transition: 0.25s;
                }

                .signup-input::placeholder {
                    color: #68758f;
                }

                .signup-input:focus {
                    border-color: #818cf8;
                    box-shadow: 0 0 0 3px rgba(129,140,248,0.13);
                }

                .signup-password-wrapper {
                    position: relative;
                }

                .signup-password-wrapper .signup-input {
                    padding-right: 75px;
                }

                .signup-toggle {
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

                .signup-error {
                    background: rgba(239,68,68,0.12);
                    border: 1px solid rgba(239,68,68,0.35);
                    color: #fca5a5;
                    padding: 11px 13px;
                    border-radius: 9px;
                    font-size: 13px;
                    margin-bottom: 16px;
                }

                .signup-button {
                    width: 100%;
                    height: 48px;
                    border: none;
                    border-radius: 11px;
                    background: linear-gradient(100deg,#6366f1,#8b5cf6);
                    color: white;
                    font-size: 15px;
                    font-weight: 700;
                    cursor: pointer;
                    margin-top: 5px;
                    transition: 0.25s;
                    box-shadow: 0 8px 25px rgba(99,102,241,0.25);
                }

                .signup-button:hover:not(:disabled) {
                    transform: translateY(-2px);
                    box-shadow: 0 12px 30px rgba(99,102,241,0.4);
                }

                .signup-button:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }

                .signup-login-link {
                    text-align: center;
                    color: #9ca9c2;
                    font-size: 13px;
                    margin-top: 16px;
                }

                .signup-login-link a {
                    color: #a5b4fc;
                    font-weight: 700;
                    text-decoration: none;
                }

                .signup-login-link a:hover {
                    text-decoration: underline;
                }

                @media (max-width: 750px) {
                    .signup-wrapper {
                        max-width: 480px;
                        grid-template-columns: 1fr;
                    }

                    .signup-brand {
                        padding: 30px;
                        gap: 30px;
                    }

                    .signup-brand-content h1 {
                        font-size: 30px;
                    }

                    .signup-footer {
                        display: none;
                    }

                    .signup-form-section {
                        padding: 35px 30px 40px;
                    }
                }

                @media (max-width: 380px) {
                    .signup-form-section,
                    .signup-brand {
                        padding-left: 22px;
                        padding-right: 22px;
                    }
                }
            `}</style>

            <div className="signup-wrapper">

                {/* LEFT BRANDING SECTION */}
                <div className="signup-brand">

                    <div className="signup-logo">
                        <div className="signup-logo-icon">✦</div>
                        <span>RAG INTELLIGENCE</span>
                    </div>

                    <div className="signup-brand-content">
                        <h1>
                            Start Your
                            <br />
                            <span>Intelligent</span>
                            <br />
                            Journey.
                        </h1>

                        <p>
                            Create your account and unlock a smarter
                            way to interact with your documents using
                            AI-powered knowledge retrieval.
                        <br /><br />

                            Upload PDFs, ask questions in natural language,
                            and get intelligent answers based on your documents.
                        </p>
                    </div>

                    <div className="signup-footer">
                        © 2026 RAG Intelligence. All rights reserved.
                    </div>

                </div>

                {/* RIGHT SIGNUP SECTION */}
                <div className="signup-form-section">

                    <div className="signup-heading">
                        <h2>Create Account ✨</h2>
                        <p>Join us and get started with your AI assistant.</p>
                    </div>

                    <form onSubmit={handleSignup}>

                        <div className="signup-input-group">
                            <label htmlFor="name">Full Name</label>

                            <input
                                id="name"
                                className="signup-input"
                                type="text"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                autoComplete="name"
                                minLength={2}
                                maxLength={100}
                                required
                            />
                        </div>

                        <div className="signup-input-group">
                            <label htmlFor="signup-email">Email Address</label>

                            <input
                                id="signup-email"
                                className="signup-input"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="signup-input-group">
                            <label htmlFor="signup-password">Password</label>

                            <div className="signup-password-wrapper">
                                <input
                                    id="signup-password"
                                    className="signup-input"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Minimum 8 characters"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={128}
                                    required
                                />

                                <button
                                    type="button"
                                    className="signup-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? "HIDE" : "SHOW"}
                                </button>
                            </div>
                        </div>

                        <div className="signup-input-group">
                            <label htmlFor="confirm-password">
                                Confirm Password
                            </label>

                            <div className="signup-password-wrapper">
                                <input
                                    id="confirm-password"
                                    className="signup-input"
                                    type={showConfirmPassword ? "text" : "password"}
                                    placeholder="Re-enter your password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="signup-toggle"
                                    onClick={() =>
                                        setShowConfirmPassword(!showConfirmPassword)
                                    }
                                >
                                    {showConfirmPassword ? "HIDE" : "SHOW"}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="signup-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="signup-button"
                            disabled={loading}
                        >
                            {loading ? "Creating Account..." : "Create Account →"}
                        </button>

                    </form>

                    <div className="signup-login-link">
                        Already have an account?{" "}
                        <Link to="/login">Sign In</Link>
                    </div>

                </div>

            </div>

        </div>
    );
}

export default Signup;
