import { useState, useEffect } from "react";
import axios from "axios";


// ── Replace with your actual Header component ────────────────────────────────
import Header from "../components/Header";

const API = "http://localhost:5001";

// ── FAQ data — edit text to suit your platform ───────────────────────────────
const FAQS = [
  {
    q: "Why hasn't my report been reviewed yet?",
    a: "Reports are reviewed by our admin team, usually within 24–48 hours. High-severity reports are prioritised. You'll see a status update on your dashboard once it's reviewed.",
  },
  {
    q: "Can I submit a report anonymously?",
    a: "You need an account to submit reports so we can keep you updated on progress. Your personal details are never shared publicly — only your report content is visible on the map.",
  },
  {
    q: "How is my location data used?",
    a: "Location data is used solely to place your report on the map and help route it to the right council team. We never sell your data and it's stored securely in line with UK GDPR.",
  },
  {
    q: "My report was rejected — why?",
    a: "Reports may be rejected if they're duplicates, outside our coverage area, or don't meet our community guidelines. You'll receive a reason via your dashboard. You can resubmit with more detail.",
  },
  {
    q: "How do I delete my account?",
    a: "Go to your account settings and select 'Delete account'. This will permanently remove your profile and all associated data within 30 days, in line with your GDPR right to erasure.",
  },
  {
    q: "Does CitizenSense replace 999 or council services?",
    a: "No — CitizenSense is not an emergency service. For life-threatening situations always call 999. For urgent council matters contact Cardiff Council directly at cardiff.gov.uk.",
  },
  {
    q: "What happens to my report after it's approved?",
    a: "Approved reports are shared with the relevant Cardiff Council team for review and action. You'll be able to track the status (Pending → Under review → Resolved) on your dashboard.",
  },
  {
    q: "Can I use CitizenSense on my phone?",
    a: "Yes — CitizenSense is fully responsive and works on all modern mobile browsers. We recommend using location services for the most accurate pin placement when submitting reports.",
  },
];

const REASONS = [
  "General question",
  "Bug report",
  "Report a problem with a report",
  "Account issue",
  "Data & privacy request",
  "Partnership enquiry",
  "Feedback",
  "Other",
];

const RESPONSE_TIMES = [
  { label: "General enquiries",        time: "Within 24 hours"      },
  { label: "Bug reports",              time: "Within 48 hours"      },
  { label: "Data & privacy requests",  time: "Within 72 hours"      },
  { label: "Partnership enquiries",    time: "Within 5 working days" },
];

const CONTACT_OPTIONS = [
  {
    icon: "✉️",
    name: "Email",
    // ── Replace with your actual support email ──
    desc: "support@citizensense.co.uk",
    tag: "Replies within 24h",
    urgent: false,
  },
  {
    icon: "🏠",
    name: "Council",
    desc: "For urgent city issues, contact your local Council directly at council.gov.uk",
    tag: "For urgent matters",
    urgent: false,
  },
  {
    icon: "🚨",
    name: "Emergency services",
    desc: "CitizenSense is not an emergency service. For life-threatening situations always call 999.",
    tag: "Call 999 in emergencies",
    urgent: true,
  },
];

const TOPICS = ["General enquiry", "Report an issue", "Give feedback", "Data & privacy"];

export default function Contact() {
  const user  = JSON.parse(localStorage.getItem("user") || "null");
  const token = localStorage.getItem("token");

  // Form state
  const [activeTopic, setActiveTopic] = useState("General enquiry");
  const [firstName,   setFirstName]   = useState(user?.name?.split(" ")[0] || "");
  const [lastName,    setLastName]     = useState(user?.name?.split(" ").slice(1).join(" ") || "");
  const [email,       setEmail]       = useState(user?.email || "");
  const [reason,      setReason]      = useState("General question");
  const [message,     setMessage]     = useState("");
  const [agreed,      setAgreed]      = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const [submitted,   setSubmitted]   = useState(false);
  const [error,       setError]       = useState("");

  // FAQ state — tracks which FAQ is open
  const [openFaq, setOpenFaq] = useState(null);

  // Sync reason with active topic
  useEffect(() => {
    const map = {
      "General enquiry": "General question",
      "Report an issue": "Bug report",
      "Give feedback":   "Feedback",
      "Data & privacy":  "Data & privacy request",
    };
    setReason(map[activeTopic] || "General question");
  }, [activeTopic]);

  const isValid = firstName.trim() && email.trim() && message.trim() && agreed;

  const handleSubmit = async () => {
    if (!isValid) return;
    setSubmitting(true);
    setError("");
    try {
      // ── Replace this endpoint with your actual contact/enquiry endpoint ──
      await axios.post(
        `${API}/api/contact`,
        { firstName, lastName, email, reason, message },
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again or email us directly.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setMessage("");
    setAgreed(false);
    setError("");
  };

  return (
    <div className="ct">
      <Header />

      {/* ── Hero ── */}
      <div className="ct-hero">
        <h1>Get in touch</h1>
        <p>Have a question, spotted a bug, or want to give feedback? We'd love to hear from you. Most queries are answered within 24 hours.</p>
        <div className="ct-topic-btns">
          {TOPICS.map((t) => (
            <button
              key={t}
              className={`ct-topic-btn ${activeTopic === t ? "active" : ""}`}
              onClick={() => setActiveTopic(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ── Trust badges ── */}
      <div className="ct-trust">
        {[
          { icon: "🔒", title: "Your data is safe",               body: "We never sell your data. Location info is anonymised and stored securely in line with UK GDPR." },
          { icon: "💬", title: "We read every message",           body: "Every message sent through this form is reviewed by our team. We aim to respond within 24 hours." },
          { icon: "⭐", title: "Your reports make a difference",  body: "Reports submitted through CitizenSense are shared with local Council for review and action." },
        ].map((b) => (
          <div key={b.title} className="ct-trust-card">
            <div className="ct-trust-icon">{b.icon}</div>
            <div className="ct-trust-title">{b.title}</div>
            <div className="ct-trust-body">{b.body}</div>
          </div>
        ))}
      </div>

      {/* ── Main two-col ── */}
      <div className="ct-main">

        {/* Form card */}
        <div className="ct-form-card">
          {submitted ? (
            <div className="ct-success">
              <div className="ct-success-icon">✓</div>
              <h3>Message sent!</h3>
              <p>Thanks for reaching out. We'll get back to you at <strong>{email}</strong> within 24 hours.</p>
              <span className="ct-success-reset" onClick={handleReset}>Send another message</span>
            </div>
          ) : (
            <>
              <div className="ct-form-heading">{activeTopic}</div>
              <div className="ct-form-sub">Ask us anything about the platform</div>

              <div className="ct-name-row">
                <div className="ct-field" style={{ marginBottom: 0 }}>
                  <label className="ct-label">First name</label>
                  <input
                    className="ct-input"
                    placeholder="Jane"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="ct-field" style={{ marginBottom: 0 }}>
                  <label className="ct-label">Last name <span style={{ color: "#aaa", fontWeight: 400 }}>(optional)</span></label>
                  <input
                    className="ct-input"
                    placeholder="Smith"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>

              <div className="ct-field">
                <label className="ct-label">Email address</label>
                <input
                  className="ct-input"
                  type="email"
                  placeholder="jane@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="ct-field">
                <label className="ct-label">Reason for contact</label>
                <select className="ct-select" value={reason} onChange={(e) => setReason(e.target.value)}>
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>

              <div className="ct-field">
                <label className="ct-label">Message</label>
                <textarea
                  className="ct-textarea"
                  placeholder="Tell us what's on your mind..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div className="ct-checkbox-row">
                <input
                  type="checkbox"
                  id="ct-agree"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                <label htmlFor="ct-agree">
                  I agree to my message being stored and used to respond to my enquiry, in line with the{" "}
                </label>
              </div>

              {error && <div className="ct-error">{error}</div>}

              <button
                className="ct-submit-btn"
                onClick={handleSubmit}
                disabled={!isValid || submitting}
              >
                {submitting ? "Sending…" : "Send message"}
              </button>
            </>
          )}
        </div>

        {/* Right column */}
        <div className="ct-right">

          {/* Other ways to reach us */}
          <div className="ct-contact-card">
            <div className="ct-contact-card-title">Other ways to reach us</div>
            {CONTACT_OPTIONS.map((o) => (
              <div key={o.name} className="ct-contact-option">
                <div className="ct-contact-option-icon">{o.icon}</div>
                <div>
                  <div className="ct-contact-option-name">{o.name}</div>
                  <div className="ct-contact-option-desc">{o.desc}</div>
                  <span className={`ct-contact-option-tag ${o.urgent ? "urgent" : ""}`}>{o.tag}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Response times */}
          <div className="ct-response-card">
            <div className="ct-response-card-title">Response times</div>
            {RESPONSE_TIMES.map((r) => (
              <div key={r.label} className="ct-response-row">
                <span className="ct-response-label">{r.label}</span>
                <span className="ct-response-time">{r.time}</span>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* ── FAQ ── */}
      <div className="ct-faq">
        <div className="ct-faq-label">Frequently asked questions</div>
        <div className="ct-faq-grid">
          {FAQS.map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={i} className="ct-faq-item" onClick={() => setOpenFaq(isOpen ? null : i)}>
                <div className="ct-faq-question">
                  <span>{faq.q}</span>
                  <span className={`ct-faq-chevron ${isOpen ? "open" : ""}`}>▾</span>
                </div>
                {isOpen && <div className="ct-faq-answer">{faq.a}</div>}
              </div>
            );
          })}
        </div>
      </div>

   
    </div>
  );
}