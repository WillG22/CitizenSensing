import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API = "http://localhost:5001";

export default function ForgottenPassword() {
  const navigate = useNavigate();

  const [step,        setStep]        = useState("email"); // "email" | "sent" | "reset"
  const [email,       setEmail]       = useState("");
  const [code,        setCode]        = useState("");
  const [newPw,       setNewPw]       = useState("");
  const [confirmPw,   setConfirmPw]   = useState("");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [pwSuccess,   setPwSuccess]   = useState(false);

  // ── Step 1: request reset email ───────────────────────────────────────────
  const handleRequestReset = async () => {
    if (!email.trim()) { setError("Please enter your email address."); return; }
    setError("");
    setLoading(true);
    try {
      // ── Replace with your actual forgot-password endpoint ──
      await axios.post(`${API}/api/auth/forgot-password`, { email });
      setStep("sent");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: submit new password ───────────────────────────────────────────
  const handleResetPassword = async () => {
    setError("");
    if (newPw.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (newPw !== confirmPw) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      // ── Replace with your actual reset-password endpoint ──
      await axios.post(`${API}/api/auth/reset-password`, { token: code, newPassword: newPw });
      setPwSuccess(true);
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired reset code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        {/* ── Step 1: Enter email ── */}
        {step === "email" && (
          <>
            <h1 style={styles.title}>Forgotten Password?</h1>
            <p style={styles.subtitle}>
              Enter the email address linked to your account and we'll send you a reset link.
            </p>

            <input
              style={styles.input}
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleRequestReset()}
              autoFocus
            />

            {error && <div style={styles.error}>{error}</div>}

            <button
              style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
              onClick={handleRequestReset}
              disabled={loading}
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>

            <div style={styles.links}>
              <span style={styles.link} onClick={() => navigate("/login")}>Back to Login</span>
            </div>
          </>
        )}

        {/* ── Step 2: Email sent confirmation ── */}
        {step === "sent" && (
          <>
            <div style={styles.iconWrap}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="16" fill="#EAF3DE"/>
                <path d="M10 16l4 4 8-8" stroke="#2e6b0a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h1 style={styles.title}>Check your inbox</h1>
            <p style={styles.subtitle}>
              We've sent a password reset link to <strong>{email}</strong>.
              Check your spam folder if you don't see it within a few minutes.
            </p>

            <button
              style={{ ...styles.btn, marginTop: 8 }}
              onClick={() => setStep("reset")}
            >
              I have a reset code
            </button>

            <div style={styles.links}>
              <span style={styles.link} onClick={handleRequestReset}>Resend email</span>
              <span style={{ color: "#ccc", margin: "0 8px" }}>·</span>
              <span style={styles.link} onClick={() => navigate("/login")}>Back to Login</span>
            </div>
          </>
        )}

        {/* ── Step 3: Enter code + new password ── */}
        {step === "reset" && !pwSuccess && (
          <>
            <h1 style={styles.title}>Reset Password</h1>
            <p style={styles.subtitle}>
              Enter the code from your email and choose a new password.
            </p>

            <input
              style={styles.input}
              type="text"
              placeholder="Reset code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
            />

            <input
              style={styles.input}
              type="password"
              placeholder="New password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
            />

            <input
              style={styles.input}
              type="password"
              placeholder="Confirm new password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleResetPassword()}
            />

            {error && <div style={styles.error}>{error}</div>}

            <button
              style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
              onClick={handleResetPassword}
              disabled={loading}
            >
              {loading ? "Updating…" : "Update password"}
            </button>

            <div style={styles.links}>
              <span style={styles.link} onClick={() => setStep("sent")}>Back</span>
            </div>
          </>
        )}

        {/* ── Step 4: Success ── */}
        {step === "reset" && pwSuccess && (
          <>
            <div style={styles.iconWrap}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="16" fill="#EAF3DE"/>
                <path d="M10 16l4 4 8-8" stroke="#2e6b0a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h1 style={styles.title}>Password updated!</h1>
            <p style={styles.subtitle}>
              Your password has been changed successfully. Redirecting you to login…
            </p>
          </>
        )}

      </div>
    </div>
  );
}

// ── Inline styles matching the login page aesthetic ───────────────────────────
const styles = {
  page: {
    minHeight: "100vh",
    background: "#f0f0f0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    background: "#fff",
    borderRadius: 12,
    padding: "40px 36px",
    width: "100%",
    maxWidth: 380,
    boxShadow: "0 2px 16px rgba(0,0,0,0.08)",
    display: "flex",
    flexDirection: "column",
    gap: 0,
  },
  iconWrap: {
    display: "flex",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: 700,
    color: "#1a1a1a",
    textAlign: "center",
    marginBottom: 10,
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  subtitle: {
    fontSize: 14,
    color: "#777",
    textAlign: "center",
    lineHeight: 1.6,
    marginBottom: 22,
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  input: {
    width: "100%",
    padding: "13px 14px",
    border: "1.5px solid #d0d5dd",
    borderRadius: 8,
    fontSize: 15,
    color: "#1a1a1a",
    background: "#f5f7fa",
    outline: "none",
    marginBottom: 12,
    fontFamily: "system-ui, -apple-system, sans-serif",
    boxSizing: "border-box",
  },
  btn: {
    width: "100%",
    padding: "13px",
    border: "none",
    borderRadius: 8,
    background: "#2D7DD2",
    color: "#fff",
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer",
    marginTop: 4,
    marginBottom: 18,
    fontFamily: "system-ui, -apple-system, sans-serif",
    transition: "opacity 0.12s",
  },
  links: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 0,
    flexWrap: "wrap",
  },
  link: {
    fontSize: 14,
    color: "#2D7DD2",
    cursor: "pointer",
    textDecoration: "none",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  error: {
    fontSize: 13,
    color: "#a32d2d",
    background: "#fcebeb",
    border: "1px solid #f7c1c1",
    borderRadius: 7,
    padding: "8px 12px",
    marginBottom: 10,
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
};