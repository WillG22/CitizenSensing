import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";


// ── Replace with your actual Header component ────────────────────────────────
import Header from "../components/Header";

const API = "http://localhost:5001";

// ── Helpers ──────────────────────────────────────────────────────────────────
function parseDate(str) {
  if (!str) return new Date(0);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str.slice(0, 10))) {
    const [y, m, d] = str.slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(str);
}

function timeAgo(str) {
  const diff = Math.floor((Date.now() - parseDate(str)) / 1000);
  if (diff < 60)    return "just now";
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function formatDate(str) {
  if (!str) return "—";
  return parseDate(str).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function memberSince(str) {
  if (!str) return "—";
  return parseDate(str).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

function avatarProps(name = "") {
  const parts    = name.trim().split(/\s+/);
  const initials = parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0]?.[0] || "?").toUpperCase();
  const COLOURS  = [
    { bg: "#c8ddf5", color: "#185fa5" },
    { bg: "#c5e0a8", color: "#2e6b0a" },
    { bg: "#f5ddb0", color: "#854f0b" },
    { bg: "#f5c0bc", color: "#c0392b" },
    { bg: "#d5cff5", color: "#534ab7" },
    { bg: "#b0e5d5", color: "#0f6e56" },
  ];
  let hash = 0;
  for (const c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash);
  return { initials: initials.toUpperCase(), ...COLOURS[Math.abs(hash) % COLOURS.length] };
}

function statusPillClass(s) {
  if (!s || s === "pending")  return "pending";
  if (s === "flagged")        return "under-review";
  if (s === "resolved")       return "resolved";
  if (s === "in_progress" || s === "in-progress") return "in-progress";
  return "pending";
}

function statusLabel(s) {
  const map = { pending: "Pending", flagged: "Under review", resolved: "Resolved", in_progress: "In progress", "in-progress": "In progress" };
  return map[s] || (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Pending");
}

function statusDotColor(s) {
  if (s === "resolved")      return "#639922";
  if (s === "in_progress" || s === "in-progress") return "#378add";
  if (s === "flagged")       return "#ba7517";
  return "#aaa";
}

function pwStrength(pw) {
  let score = 0;
  if (pw.length >= 8)          score++;
  if (/[A-Z]/.test(pw))        score++;
  if (/[0-9]/.test(pw))        score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

// ── Badge definitions ─────────────────────────────────────────────────────────
const BADGES = [
  { id: "first_report",    name: "First Report",       icon: "🌱", bg: "#eaf3de", earned: (r) => r.total >= 1         },
  { id: "map_maker",       name: "Map Maker",           icon: "📍", bg: "#e6f1fb", earned: (r) => r.total >= 3         },
  { id: "verified_x5",     name: "Verified x5",         icon: "✓",  bg: "#f0ede8", earned: (r) => r.confirmed >= 5     },
  { id: "trusted_reporter",name: "Trusted Reporter",    icon: "⭐", bg: "#faeeda", earned: (r) => r.total >= 5 && r.confirmed >= 5 },
  { id: "champ",           name: "Community Champion",  icon: "🏆", bg: "#f5f3ef", earned: (r) => r.total >= 10        },
  { id: "hotspot",         name: "Hotspot Hunter",      icon: "🔥", bg: "#fdecea", earned: (r) => r.total >= 8         },
  { id: "city_fixer",      name: "City Fixer",          icon: "🔧", bg: "#f0ede8", earned: (r) => r.resolved >= 3      },
  { id: "top_contrib",     name: "Top Contributor",     icon: "🥇", bg: "#faeeda", earned: (r) => r.total >= 20        },
];

function computeLevel(stats) {
  if (stats.total >= 10 && stats.confirmed >= 5) return { name: "Community Champion", icon: "🏆", next: null,               progress: 100, nextTarget: 10 };
  if (stats.total >= 5  && stats.confirmed >= 5) return { name: "Trusted Reporter",   icon: "⭐", next: "Community Champion", progress: (stats.total / 10) * 100, nextTarget: 10 };
  if (stats.confirmed >= 5)                      return { name: "Verified x5",         icon: "✓",  next: "Trusted Reporter",  progress: (stats.total / 5) * 100,  nextTarget: 5  };
  if (stats.total >= 3)                          return { name: "Map Maker",           icon: "📍", next: "Verified x5",       progress: (stats.confirmed / 5) * 100, nextTarget: 5 };
  if (stats.total >= 1)                          return { name: "First Reporter",       icon: "🌱", next: "Map Maker",         progress: (stats.total / 3) * 100,  nextTarget: 3  };
  return                                                { name: "New Member",           icon: "👤", next: "First Reporter",   progress: 0, nextTarget: 1 };
}

// ── Nav items ─────────────────────────────────────────────────────────────────
const NAV = [
  { id: "profile",      label: "My profile",         icon: "👤" },
  { id: "account",      label: "Account details",    icon: "🖇️" },
  { id: "home_area",    label: "Home area",          icon: "🏠" },
  { id: "security",     label: "Security",           icon: "🔒" },
  null, // divider
  { id: "activity",     label: "My activity",        icon: "📈" },
  { id: "badges",       label: "Badges & reputation",icon: "🏆" },
  null, // divider
  { id: "danger",       label: "Danger zone",        icon: "⚠️", danger: true },
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function Profile() {
  const navigate      = useNavigate();
  const storedUser    = JSON.parse(localStorage.getItem("user") || "null");
  const token         = localStorage.getItem("token");

  const [activePanel, setActivePanel]   = useState("profile");
  const [reports,     setReports]       = useState([]);
  const [loading,     setLoading]       = useState(true);

  // Account details form
  const [firstName,    setFirstName]    = useState(storedUser?.name?.split(" ")[0] || "");
  const [lastName,     setLastName]     = useState(storedUser?.name?.split(" ").slice(1).join(" ") || "");
  const [email,        setEmail]        = useState(storedUser?.email || "");
  const [displayName,  setDisplayName]  = useState(storedUser?.display_name || storedUser?.name?.split(" ")[0]?.toLowerCase() + "." + (storedUser?.name?.split(" ")[1]?.[0]?.toLowerCase() || "") || "");
  const [phone,        setPhone]        = useState(storedUser?.phone || "");
  const [accountSaved, setAccountSaved] = useState(false);
  const [accountError, setAccountError] = useState("");

  // Home area
  const [postcode,     setPostcode]     = useState(storedUser?.postcode || "");
 
  const [areaSaved,    setAreaSaved]    = useState(false);

  // Security
  const [currentPw,    setCurrentPw]    = useState("");
  const [newPw,        setNewPw]        = useState("");
  const [confirmPw,    setConfirmPw]    = useState("");
  const [pwSaved,      setPwSaved]      = useState(false);
  const [pwError,      setPwError]      = useState("");

  
  // ── Fetch user's reports ──────────────────────────────────────────────────
  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      // ── Replace with your actual my-reports endpoint ──
      const res = await axios.get(`${API}/api/reports/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReports(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  // ── Derived stats ─────────────────────────────────────────────────────────
  const stats = {
    total:     reports.length,
    resolved:  reports.filter((r) => r.status === "resolved").length,
    confirmed: storedUser?.confirmations_given || 0,
    verified:  reports.reduce((s, r) => s + (r.confirms || 0), 0),
  };

  const level        = computeLevel(stats);
  const earnedBadges = BADGES.map((b) => ({ ...b, isEarned: b.earned(stats) }));

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleSaveAccount = async () => {
    setAccountError("");
    try {
      const res = await axios.patch(
        // ── Replace with your actual user update endpoint ──
        `${API}/api/users/${storedUser?.id}`,
        { name: `${firstName} ${lastName}`.trim(), email, display_name: displayName, phone },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      localStorage.setItem("user", JSON.stringify({ ...storedUser, ...res.data }));
      setAccountSaved(true);
      setTimeout(() => setAccountSaved(false), 3000);
    } catch (err) {
      setAccountError("Failed to save. Please try again.");
      console.error(err);
    }
  };

  const handleSaveArea = async () => {
    try {
      await axios.patch(
        `${API}/api/users/${storedUser?.id}`,
        { postcode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      localStorage.setItem("user", JSON.stringify({ ...storedUser, postcode}));
      setAreaSaved(true);
      setTimeout(() => setAreaSaved(false), 3000);
    } catch (err) { console.error(err); }
  };

  const handleLocate = () => {
    if (!navigator.geolocation) { alert("Geolocation not supported"); return; }
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
        const data = await res.json();
        const pc   = data.address?.postcode || "";
        if (pc) setPostcode(pc);
      } catch (err) { console.error(err); }
    });
  };

  const handleChangePassword = async () => {
    setPwError("");
    if (newPw.length < 8) { setPwError("Password must be at least 8 characters."); return; }
    if (newPw !== confirmPw) { setPwError("Passwords do not match."); return; }
    try {
      // ── Replace with your actual change-password endpoint ──
      await axios.post(
        `${API}/api/auth/change-password`,
        { currentPassword: currentPw, newPassword: newPw },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPwSaved(true);
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      setTimeout(() => setPwSaved(false), 3000);
    } catch (err) {
      setPwError(err.response?.data?.message || "Failed to update password.");
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Are you sure you want to delete your account? This cannot be undone.")) return;
    try {
      await axios.delete(`${API}/api/users/${storedUser?.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      localStorage.clear();
      navigate("/");
    } catch (err) { console.error(err); }
  };

  const av = avatarProps(storedUser?.name || storedUser?.email || "?");
  const strength = pwStrength(newPw);
  const strengthColor = ["#f0ede8","#e24b4a","#ba7517","#378add","#639922"][strength];
  const strengthWidth  = ["0%","25%","50%","75%","100%"][strength];

  const Sk = ({ w, h }) => <div className="pf-skeleton" style={{ width: w, height: h }} />;

  // ── Render panels ─────────────────────────────────────────────────────────
  const renderPanel = () => {
    switch (activePanel) {

      // ── My Profile ──────────────────────────────────────────────────────
      case "profile": return (
        <div className="pf-panel">
          <div className="pf-profile-top">
            <div className="pf-avatar-wrap">
              <div className="pf-avatar" style={{ background: av.bg, color: av.color }}>{av.initials}</div>
              <div className="pf-avatar-edit">✎</div>
            </div>
            <div className="pf-profile-info">
              <div className="pf-profile-name">{storedUser?.name || "—"}</div>
              <div className="pf-profile-email">{storedUser?.email}</div>
              <div className="pf-profile-badges">
                <span className="pf-badge member">Member since {memberSince(storedUser?.created_at)}</span>
                <span className="pf-badge verified">✓ Verified</span>
                {stats.total >= 5 && <span className="pf-badge trusted">★ Trusted Reporter</span>}
              </div>
            </div>
          </div>

          <div className="pf-stats-row">
            <div className="pf-stat-cell">
              <div className="pf-stat-num">{loading ? "—" : stats.total}</div>
              <div className="pf-stat-label">Reports<br/>submitted</div>
            </div>
            <div className="pf-stat-cell">
              <div className="pf-stat-num green">{loading ? "—" : stats.resolved}</div>
              <div className="pf-stat-label">Resolved</div>
            </div>
            <div className="pf-stat-cell">
              <div className="pf-stat-num blue">{stats.confirmed}</div>
              <div className="pf-stat-label">Verifications<br/>given</div>
            </div>
            <div className="pf-stat-cell">
              <div className="pf-stat-num amber">{loading ? "—" : stats.verified}</div>
              <div className="pf-stat-label">Times verified<br/>by others</div>
            </div>
          </div>

          <div className="pf-progress-section">
            <div className="pf-progress-label">Trusted Reporter Progress</div>
            <div className="pf-progress-row">
              <span className="pf-progress-next">Next badge: {level.next || "Max level reached"}</span>
              <span className="pf-progress-count">{stats.total} / {level.nextTarget} reports</span>
            </div>
            <div className="pf-progress-track">
              <div className="pf-progress-fill" style={{ width: `${Math.min(level.progress, 100)}%` }} />
            </div>
            {level.next && (
              <div className="pf-progress-hint">Submit {Math.max(level.nextTarget - stats.total, 0)} more verified reports to earn {level.next} status.</div>
            )}
          </div>

          <div className="pf-contrib-section">
            <div className="pf-contrib-label">Recent Contributions</div>
            {loading
              ? Array(3).fill(null).map((_, i) => <div key={i} style={{ padding: "10px 0", borderBottom: "1px solid #f5f3ef" }}><Sk w="80%" h={12} /></div>)
              : reports.length === 0
              ? <div style={{ fontSize: 13, color: "#bbb", padding: "10px 0" }}>No reports yet.</div>
              : reports.slice(0, 5).map((r) => (
                <div key={r.id} className="pf-contrib-item">
                  <div className="pf-contrib-left">
                    <div className="pf-contrib-dot" style={{ background: statusDotColor(r.status) }} />
                    <span className="pf-contrib-title">{r.title} — {r.address?.split(",")[0]}</span>
                  </div>
                  <span className={`pf-contrib-pill ${statusPillClass(r.status)}`}>{statusLabel(r.status)}</span>
                  <span className="pf-contrib-date">{formatDate(r.date)}</span>
                </div>
              ))
            }
          </div>
        </div>
      );

      // ── Account Details ─────────────────────────────────────────────────
      case "account": return (
        <div className="pf-panel">
          <div className="pf-panel-header">
            <div className="pf-panel-title">Account details</div>
            <div className="pf-panel-sub">Update your name, email and display preferences</div>
          </div>
          <div className="pf-section">
            <div className="pf-two-col">
              <div className="pf-field" style={{ marginBottom: 0 }}>
                <label className="pf-label">First name</label>
                <input className="pf-input" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" />
              </div>
              <div className="pf-field" style={{ marginBottom: 0 }}>
                <label className="pf-label">Last name</label>
                <input className="pf-input" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" />
              </div>
            </div>
            <div className="pf-field">
              <label className="pf-label">Email address</label>
              <input className="pf-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
            </div>
            <div className="pf-field">
              <label className="pf-label">Display name <span className="pf-label-hint">(shown on public reports)</span></label>
              <div className="pf-label-body">This is what other users see when you verify a report. Use a nickname if you prefer privacy.</div>
              <input className="pf-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="j.davies" />
            </div>
            <div className="pf-field">
              <label className="pf-label">Phone number <span className="pf-label-hint">(optional)</span></label>
              <div className="pf-label-body">Used only for urgent alerts about reports near your home area. Never shared publicly.</div>
              <input className="pf-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+44 7700 000000" />
            </div>
            {accountSaved && <div className="pf-save-success">✓ Changes saved</div>}
            {accountError && <div className="pf-save-error">{accountError}</div>}
            <button className="pf-save-btn" onClick={handleSaveAccount}>Save changes</button>
          </div>
        </div>
      );

    

      // ── Home Area ────────────────────────────────────────────────────────
      case "home_area": return (
        <div className="pf-panel">
          <div className="pf-panel-header">
            <div className="pf-panel-title">Home area</div>
            <div className="pf-panel-sub">Used to show nearby reports on your dashboard — not shared publicly</div>
          </div>
          <div className="pf-section">
            <div className="pf-field">
              <label className="pf-label">Home postcode or address</label>
              <div className="pf-label-body">We use this to personalise your dashboard feed and send nearby alerts. Your exact address is never shown on the map.</div>
              <div className="pf-location-row">
                <input className="pf-input" value={postcode} onChange={(e) => setPostcode(e.target.value)} placeholder="e.g. CF3 3BX" />
                <button className="pf-locate-btn" onClick={handleLocate}>
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                    <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.4"/>
                    <circle cx="7" cy="7" r="2" fill="currentColor"/>
                  </svg>
                  Use my location
                </button>
              </div>
            </div>
    
            {areaSaved && <div className="pf-save-success">✓ Home area saved</div>}
            <button className="pf-save-btn" onClick={handleSaveArea}>Save home area</button>
          </div>
        </div>
      );

      // ── Security ─────────────────────────────────────────────────────────
      case "security": return (
        <div className="pf-panel">
          <div className="pf-panel-header">
            <div className="pf-panel-title">Change password</div>
          </div>
          <div className="pf-section">
            <div className="pf-field">
              <label className="pf-label">Current password</label>
              <input className="pf-input" type="password" placeholder="Enter current password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
            </div>
            <div className="pf-field">
              <label className="pf-label">New password</label>
              <div className="pf-label-body">At least 8 characters, including a number and symbol</div>
              <input className="pf-input" type="password" placeholder="New password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              {newPw.length > 0 && (
                <div className="pf-pw-strength" style={{ width: strengthWidth, background: strengthColor }} />
              )}
            </div>
            <div className="pf-field">
              <label className="pf-label">Confirm new password</label>
              <input className="pf-input" type="password" placeholder="Repeat new password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
            </div>
            {pwError  && <div className="pf-pw-error">{pwError}</div>}
            {pwSaved  && <div className="pf-save-success">✓ Password updated</div>}
            <button className="pf-save-btn" onClick={handleChangePassword}>Update password</button>
          </div>

          
          <div className="pf-section">

         
          </div>
        </div>
      );

      // ── My Activity ──────────────────────────────────────────────────────
      case "activity": return (
        <div className="pf-panel">
          <div className="pf-panel-header">
            <div className="pf-panel-title">My activity</div>
            <div className="pf-panel-sub">Your recent actions on CitizenSense</div>
          </div>
          <div className="pf-section">
            {loading
              ? Array(5).fill(null).map((_, i) => <div key={i} style={{ padding: "12px 0", borderBottom: "1px solid #f5f3ef" }}><Sk w="80%" h={12} /></div>)
              : reports.length === 0
              ? <div style={{ fontSize: 13, color: "#bbb", padding: "10px 0" }}>No activity yet.</div>
              : reports.map((r) => (
                <div key={r.id} className="pf-activity-item">
                  <div className="pf-activity-left">
                    <div className="pf-activity-dot" style={{
                      background: r.status === "resolved" ? "#639922" : r.status === "in_progress" ? "#378add" : "#ba7517"
                    }} />
                    <div className="pf-activity-text">
                      <strong>{r.title}</strong> — {r.address?.split(",")[0]}
                      <span style={{ marginLeft: 8 }}>
                        <span className={`pf-contrib-pill ${statusPillClass(r.status)}`}>{statusLabel(r.status)}</span>
                      </span>
                    </div>
                  </div>
                  <div className="pf-activity-time">{formatDate(r.date)}</div>
                </div>
              ))
            }
          </div>
        </div>
      );

      // ── Badges & Reputation ──────────────────────────────────────────────
      case "badges": return (
        <div className="pf-panel">
          <div className="pf-panel-header">
            <div className="pf-panel-title">Badges &amp; reputation</div>
            <div className="pf-panel-sub">Earned through verified contributions to your community</div>
          </div>
          <div className="pf-section">
            <div style={{ fontSize: 12, color: "#aaa", marginBottom: 10 }}>Your current level</div>
            <div className="pf-level-row">
              <div className="pf-level-icon">{level.icon}</div>
              <div>
                <div className="pf-level-name">{level.name}</div>
                <div className="pf-level-sub">{stats.total} verified reports · {stats.verified} community confirmations</div>
              </div>
            </div>
            {level.next && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                  <span>Next: {level.next}</span>
                  <span style={{ color: "#aaa" }}>{stats.total} / {level.nextTarget} reports</span>
                </div>
                <div className="pf-progress-track" style={{ marginBottom: 0 }}>
                  <div className="pf-progress-fill" style={{ width: `${Math.min(level.progress, 100)}%` }} />
                </div>
              </>
            )}
          </div>

          <div className="pf-section">
            <div className="pf-badges-grid">
              {earnedBadges.map((b) => (
                <div key={b.id} className="pf-badge-item" title={b.isEarned ? `${b.name} — earned!` : `${b.name} — not yet earned`}>
                  <div className={`pf-badge-circle ${b.isEarned ? "earned" : "unearned"}`} style={{ background: b.isEarned ? b.bg : "#f0ede8" }}>
                    {b.icon}
                  </div>
                  <div className={`pf-badge-name ${b.isEarned ? "" : "unearned"}`}>{b.name}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="pf-section">
            <div className="pf-badges-info">
              Badges are awarded automatically based on verified reports and community engagement. Higher reputation levels give your reports more visibility and weighting in the admin priority queue.
            </div>
          </div>
        </div>
      );

      // ── Danger Zone ──────────────────────────────────────────────────────
      case "danger": return (
        <div className="pf-panel">
          <div className="pf-panel-header">
            <div className="pf-panel-title" style={{ color: "#a32d2d" }}>Danger zone</div>
            <div className="pf-panel-sub">These actions are permanent and cannot be undone</div>
          </div>
          <div className="pf-danger-section">
            <div className="pf-danger-title">Delete your account</div>
            <div className="pf-danger-sub">
              Permanently removes your profile, reports, and all associated data within 30 days. You will be logged out immediately. This action cannot be reversed.
            </div>
            <button className="pf-danger-btn" onClick={handleDeleteAccount}>Delete my account</button>
          </div>
         
        </div>
      );

      default: return null;
    }
  };

  return (
    <div className="pf">
      <Header />
      <div className="pf-body">

        {/* Sidebar nav */}
        <nav className="pf-nav">
          {NAV.map((item, i) =>
            item === null
              ? <div key={`div-${i}`} className="pf-nav-divider" />
              : (
                <div
                  key={item.id}
                  className={`pf-nav-item ${activePanel === item.id ? "active" : ""} ${item.danger ? "danger" : ""}`}
                  onClick={() => setActivePanel(item.id)}
                >
                  <span className="pf-nav-icon">{item.icon}</span>
                  {item.label}
                </div>
              )
          )}
        </nav>

        {/* Right panel */}
        {renderPanel()}

      </div>
    </div>
  );
}