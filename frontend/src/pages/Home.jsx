import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import L from "leaflet";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Map from "../components/Map";


const API = "http://localhost:5001";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

const CATEGORIES = [
  { name: "Traffic & Transport",       icon: "🚗", bg: "#fdecea", accent: "#e24b4a" },
  { name: "Safety & Security",         icon: "🛡️",  bg: "#fdecea", accent: "#e24b4a" },
  { name: "Environment",               icon: "🌿", bg: "#eaf3de", accent: "#639922" },
  { name: "Waste & Cleanliness",       icon: "🗑️",  bg: "#e6f1fb", accent: "#378add" },
  { name: "Infrastructure Issues",     icon: "🔧", bg: "#f5f3ef", accent: "#888780" },
  { name: "Utilities & Services",      icon: "⚡", bg: "#faeeda", accent: "#ba7517" },
  { name: "Public Health",             icon: "🏥", bg: "#fdecea", accent: "#e24b4a" },
  { name: "Weather & Natural Events",  icon: "🌧️", bg: "#e6f1fb", accent: "#378add" },
  { name: "Community & Social Issues", icon: "🤝", bg: "#f5f3ef", accent: "#888780" },
];
const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.name, c]));

const SEVERITIES   = ["Low", "Medium", "High"];
const TIME_OPTIONS = [
  { label: "All time",      value: "all"   },
  { label: "Last 24 hours", value: "24h"   },
  { label: "Last 7 days",   value: "7d"    },
  { label: "Last 30 days",  value: "month" },
];
const NEAR_ME_RADIUS_KM = 1.6;
const VERIFY_THRESHOLD  = 5;

function timeAgo(dateStr, timeStr) {
  const d = new Date(dateStr);
  if (timeStr) { const [h, m] = timeStr.split(":"); d.setHours(Number(h), Number(m)); }
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function isWithinDateRange(reportDate, reportTime, range) {
  if (range === "all") return true;
  const d = new Date(reportDate);
  if (reportTime) { const [h, m] = reportTime.split(":"); d.setHours(Number(h), Number(m)); }
  if (isNaN(d)) return false;
  const cutoff = new Date();
  if (range === "24h")   cutoff.setDate(cutoff.getDate() - 1);
  if (range === "7d")    cutoff.setDate(cutoff.getDate() - 7);
  if (range === "month") cutoff.setMonth(cutoff.getMonth() - 1);
  return d >= cutoff;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R    = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function thisWeekCount(reports) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  return reports.filter((r) => new Date(r.date) >= cutoff).length;
}

function statusClass(s) {
  if (!s || s === "pending")  return "pending";
  if (s === "flagged")        return "under-review";
  if (s === "resolved")       return "resolved";
  return "pending";
}

function statusLabel(s) {
  if (!s || s === "pending")  return "Pending";
  if (s === "flagged")        return "Under review";
  if (s === "resolved")       return "Resolved";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function Home() {
  const navigate    = useNavigate();
const [currentUser, setCurrentUser] = useState(null);
  const token       = localStorage.getItem("token");

  const [reports, setReports]                   = useState([]);
  const [selectedReport, setSelectedReport]     = useState(null);
  const [search, setSearch]                     = useState("");
  const [searchPosition, setSearchPosition]     = useState(null);
  const [userPosition, setUserPosition]         = useState(null);
  const [activeCategories, setActiveCategories] = useState([]);
  const [activeSeverities, setActiveSeverities] = useState([]);
  const [dateRange, setDateRange]               = useState("all");
  const [activeTab, setActiveTab]               = useState("all");
  const [visibleCount, setVisibleCount] = useState(6);

  // { [reportId]: { confirms, upvotes, confirmed, upvoted } }
  const [interactions, setInteractions] = useState({});

useEffect(() => {
  if (!token) return;

  axios.get(`${API}/api/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  .then((res) => {
    setCurrentUser(res.data);

    // optional: keep localStorage updated
    localStorage.setItem("user", JSON.stringify(res.data));
  })
  .catch(console.error);
}, [token]);

  useEffect(() => {
    axios.get(`${API}/api/reports`).then((res) => {
      setReports(res.data);
      const init = {};
      res.data.forEach((r) => {
       init[r.id] = {
  confirms:  r.confirms  || 0,
  upvotes:   r.upvotes   || 0,
  rejections: r.rejections || 0,
  confirmed: false,
  upvoted:   false,
  rejected:  false,
};
      });
      setInteractions(init);
    }).catch(console.error);
  }, []);

  // ── Geolocation for Near me tab ──────────────────────────────────────────
  const requestLocation = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) { reject("Geolocation not supported"); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve([pos.coords.latitude, pos.coords.longitude]),
        ()    => reject("Unable to get your location")
      );
    });
  }, []);

  const handleNearMeTab = async () => {
    setActiveTab("near");
    if (userPosition) return; // already have it
    try {
      const coords = await requestLocation();
      setUserPosition(coords);
    } catch (err) {
      alert(err);
      setActiveTab("all");
    }
  };

  // ── Search ───────────────────────────────────────────────────────────────
  const handleSearch = async () => {
    if (!search) return;
    try {
      const res  = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${search}&limit=1`);
      const data = await res.json();
      if (data.length > 0) {
        setSearchPosition({ lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) });
      } else {
        alert("Location not found");
      }
    } catch (err) { console.error(err); }
  };

  // ── Filters ──────────────────────────────────────────────────────────────
  const toggleCategory = (name) =>
    setActiveCategories((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]);

  const toggleSeverity = (s) =>
    setActiveSeverities((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]);

  // Base filter (sidebar) — applied to both map AND cards
  const sidebarFiltered = reports.filter((r) => {
    const catMatch  = activeCategories.length === 0 || activeCategories.includes(r.category);
    const sevMatch  = activeSeverities.length === 0 || activeSeverities.includes(r.severity);
    const dateMatch = isWithinDateRange(r.date, r.time, dateRange);
    return catMatch && sevMatch && dateMatch;
  });

  // Tab filter — applied on top of sidebar filter for both map and cards
  const tabFiltered = (() => {
    if (activeTab === "near" && userPosition) {
      return sidebarFiltered.filter(
        (r) =>
          r.latitude &&
          r.longitude &&
          haversineKm(userPosition[0], userPosition[1], parseFloat(r.latitude), parseFloat(r.longitude)) <= NEAR_ME_RADIUS_KM
      );
    }
    if (activeTab === "mine" && currentUser) {
      // user_id from DB is a number; currentUser.id may be string — coerce both
      return sidebarFiltered.filter((r) => Number(r.user_id) === Number(currentUser.id));
    }
    return sidebarFiltered;
  })();

  // Map gets the full tab-filtered set; cards get the 3 most recent
  const mapReports  = tabFiltered;
  const cardReports = [...tabFiltered]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, visibleCount);
  // ── Interactions ─────────────────────────────────────────────────────────
  const handleConfirm = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await axios.post(
        `${API}/api/reports/${id}/confirm`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const { confirmed } = res.data;
   setInteractions((prev) => {
  const cur = prev[id];
  return {
    ...prev,
    [id]: {
      ...cur,
      confirmed,
      rejected: false, // 👈 reset
      confirms: cur.confirms + (confirmed ? 1 : -1),
      rejections: cur.rejected ? cur.rejections - 1 : cur.rejections,
    },
  };
});
    } catch (err) {
      if (err.response?.status === 401) alert("Please log in to confirm reports.");
      else console.error(err);
    }
  };

  const handleUpvote = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await axios.post(
        `${API}/api/reports/${id}/upvote`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const { upvoted } = res.data;
      setInteractions((prev) => {
        const cur = prev[id] || { confirms: 0, upvotes: 0, confirmed: false, upvoted: false };
        return { ...prev, [id]: { ...cur, upvoted, upvotes: cur.upvotes + (upvoted ? 1 : -1) } };
      });
    } catch (err) {
      if (err.response?.status === 401) alert("Please log in to upvote reports.");
      else console.error(err);
    }
  };

  const handleReject = async (e, id) => {
  e.stopPropagation();
  try {
    const res = await axios.post(
      `${API}/api/reports/${id}/reject`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const { rejected } = res.data;

  setInteractions((prev) => {
  const cur = prev[id];
  return {
    ...prev,
    [id]: {
      ...cur,
      rejected,
      confirmed: false, // 👈 reset
      rejections: cur.rejections + (rejected ? 1 : -1),
      confirms: cur.confirmed ? cur.confirms - 1 : cur.confirms,
    },
  };
});

  } catch (err) {
    console.error(err);
  }
};

  const catCount     = (name) => reports.filter((r) => r.category === name).length;
  const handleLocate = useCallback((coords) => setUserPosition(coords), []);

  return (
    <div className="home-page">
      <Header />
{currentUser?.status === "banned" && (
  <div className="home-alert banned">
    🚫 Your account has been banned. You cannot submit reports.
  </div>
)}

{currentUser?.status === "flagged" && (
  <div className="home-alert flagged">
    ⚠️ Your account is under review due to report activity.
  </div>
)}
      <div className="home-search-bar">
        <input
          type="text"
          placeholder="Search by postcode or area..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />
        <button onClick={handleSearch}>Search</button>
        <div className="home-search-stats">
      
          <strong>{thisWeekCount(reports)}</strong> reports this week
        </div>
        <button
  className="home-map-submit-btn"
  onClick={() => navigate("/submit-report")}
  disabled={currentUser?.status === "banned" || currentUser?.status === "flagged"}
>
  + Submit report
</button>
      </div>

      <div className="home-layout">

        {/* ── Sidebar ── */}
        <div className="home-sidebar">
          <div className="home-sidebar-section">
            <div className="home-sidebar-label">Category</div>
            {CATEGORIES.map((cat) => (
              <div
                key={cat.name}
                className={`home-cat-row ${activeCategories.includes(cat.name) ? "active" : ""}`}
                onClick={() => toggleCategory(cat.name)}
              >
                <div className="home-cat-icon" style={{ background: cat.bg }}>{cat.icon}</div>
                <span className="home-cat-name">{cat.name}</span>
                <span className="home-cat-count">{catCount(cat.name)}</span>
              </div>
            ))}
          </div>

          <div className="home-sidebar-section">
            <div className="home-sidebar-label">Severity</div>
            <div className="home-severity-row">
              {SEVERITIES.map((s) => (
                <button
                  key={s}
                  className={`home-sev-pill ${s.toLowerCase()} ${
                    activeSeverities.length > 0 && !activeSeverities.includes(s) ? "inactive" : ""
                  }`}
                  onClick={() => toggleSeverity(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="home-sidebar-section">
            <div className="home-sidebar-label">Time period</div>
            <div className="home-time-btns">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  className={`home-time-btn ${dateRange === t.value ? "active" : ""}`}
                  onClick={() => setDateRange(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right column ── */}
        <div className="home-right">

          <div className="home-map-wrap">
            <Map
              reports={mapReports}
              selectedReport={selectedReport}
              onSelectReport={setSelectedReport}
              searchPosition={searchPosition}
              userPosition={userPosition}
              onLocate={handleLocate}
              center={[51.4816, -3.1791]}
              zoom={13}
              style={{ height: "100%", width: "100%" }}
            />

            {selectedReport && (() => {
              const pr       = selectedReport;
              const ia       = interactions[pr.id] || { confirms: 0, upvotes: 0, confirmed: false, upvoted: false };
              const verified = ia.confirms >= VERIFY_THRESHOLD;
              const sc       = statusClass(pr.status);
              const formattedDate = pr.date
                ? new Date(pr.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) +
                  (pr.time ? ` at ${pr.time}` : "")
                : "";

              return (
                <div className="home-report-panel">
                  <button className="home-panel-close" onClick={() => setSelectedReport(null)}>✕</button>

                  {pr.image && (
                    <img src={`${API}/uploads/${pr.image}`} alt="report" className="home-panel-img" />
                  )}

                  <div className="home-panel-header">
                    <div className="home-panel-cat">{pr.category?.toUpperCase()}</div>
                    <div className="home-panel-title">{pr.title}</div>

                    <div className="home-panel-meta-row">
                      <div className="home-panel-meta-icon">
                        <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
                          <path d="M8 1.5C5.515 1.5 3.5 3.515 3.5 6c0 3.75 4.5 8.5 4.5 8.5s4.5-4.75 4.5-8.5c0-2.485-2.015-4.5-4.5-4.5Z" stroke="#e24b4a" strokeWidth="1.3" fill="#fdecea"/>
                          <circle cx="8" cy="6" r="1.5" fill="#e24b4a"/>
                        </svg>
                      </div>
                      {pr.address?.split(",").slice(0, 2).join(",")}
                    </div>

                    {formattedDate && (
                      <div className="home-panel-meta-row">
                        <div className="home-panel-meta-icon">
                          <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
                            <circle cx="8" cy="8" r="5.5" stroke="#aaa" strokeWidth="1.3"/>
                            <path d="M8 5v3.2l2 1.3" stroke="#aaa" strokeWidth="1.3" strokeLinecap="round"/>
                          </svg>
                        </div>
                        {formattedDate}
                      </div>
                    )}

                    <div className="home-panel-status-row">
                      <div className={`home-panel-status ${sc}`}>
                        <div className={`home-panel-status-dot ${sc}`} />
                        {statusLabel(pr.status)}
                      </div>
                      {verified && (
                        <div className="home-panel-verified">✓ {ia.confirms} verified</div>
                      )}
                    </div>
                  </div>

                  {pr.description && (
                    <div className="home-panel-desc">{pr.description}</div>
                  )}
                  {pr.admin_note && (
  <div className="home-panel-admin-note">
    <strong>Admin note:</strong>
    <div>{pr.admin_note}</div>
  </div>
)}

                  <div className="home-panel-actions">
                    <button
                      className={`home-panel-action-btn ${ia.confirmed ? "confirmed" : ""}`}
                      onClick={(e) => handleConfirm(e, pr.id)}
                    >
                      <svg viewBox="0 0 20 20" fill="none">
                        <path d="M4 10l4.5 4.5L16 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="home-panel-action-count">{ia.confirms}</span>
                      Confirm
                    </button>

                    <button
                      className={`home-panel-action-btn ${ia.upvoted ? "upvoted" : ""}`}
                      onClick={(e) => handleUpvote(e, pr.id)}
                    >
                      <svg viewBox="0 0 20 20" fill="none">
                        <path d="M10 4v12M10 4l-4 4M10 4l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="home-panel-action-count">{ia.upvotes}</span>
                      Me too
                    </button>

               <button
  className={`home-panel-action-btn ${ia.rejected ? "rejected" : ""}`}
  onClick={(e) => handleReject(e, pr.id)}
>
  ❌
  <span className="home-panel-action-count">{ia.rejections}</span>
  Reject
</button>
                  </div>
                </div>
              );
            })()}

           
          </div>

          {/* ── Recent reports ── */}
          <div className="home-recent">
            <div className="home-recent-header">
              <span className="home-recent-title">Recent reports near you</span>
              <span className="home-recent-viewall">View all →</span>
            </div>

            <div className="home-tabs">
              <button
                className={`home-tab ${activeTab === "all" ? "active" : ""}`}
                onClick={() => setActiveTab("all")}
              >
                All reports
              </button>
              <button
                className={`home-tab ${activeTab === "near" ? "active" : ""}`}
                onClick={handleNearMeTab}
              >
                Near me
              </button>
              <button
                className={`home-tab ${activeTab === "mine" ? "active" : ""}`}
                onClick={() => setActiveTab("mine")}
              >
                My reports
              </button>
            </div>

            <div className="home-cards">
              {cardReports.length === 0 ? (
                <p style={{ fontSize: 13, color: "#888", gridColumn: "1 / -1", padding: "8px 0" }}>
                  {activeTab === "near"
                    ? "No reports within 1 mile of your location."
                    : activeTab === "mine"
                    ? "You haven't submitted any reports yet."
                    : "No reports to show."}
                </p>
              ) : cardReports.map((r) => {
                const ia      = interactions[r.id] || { confirms: 0, upvotes: 0, confirmed: false, upvoted: false };
                const catInfo = CATEGORY_MAP[r.category] || { accent: "#aaa", bg: "#f5f3ef" };
                const verified = ia.confirms >= VERIFY_THRESHOLD;
                const sc       = statusClass(r.status);

                return (
                  <div
                    key={r.id}
                    className={`home-card ${selectedReport?.id === r.id ? "selected" : ""}`}
                    onClick={() => setSelectedReport(r)}
                  >
                    <div className="home-card-accent" style={{ background: catInfo.accent }} />
                    <div className="home-card-body">
                      <div className="home-card-top">
                        <div className="home-card-title">{r.title}</div>
                        <span
                          className="home-card-badge"
                          style={{ background: catInfo.bg, color: catInfo.accent }}
                        >
                          {r.category?.split(" & ")[0].split(" ")[0]}
                        </span>
                      </div>

                      <div className="home-card-meta">
                        {r.address?.split(",")[0]} · {timeAgo(r.date, r.time)}
                      </div>

                      {verified && (
                        <div className="home-card-verified">✓ Community verified</div>
                      )}

                      <div className="home-card-footer">
                        <div className={`home-card-status ${sc}`}>
                          <div className={`home-card-status-dot ${sc}`} />
                          {statusLabel(r.status)}
                        </div>
                        <div className="home-card-actions">
                          <button
                            className={`home-card-action-btn ${ia.confirmed ? "confirmed" : ""}`}
                            onClick={(e) => handleConfirm(e, r.id)}
                            title="I can confirm this"
                          >
                            ✓ {ia.confirms}
                          </button>
                          <button
                            className={`home-card-action-btn ${ia.upvoted ? "upvoted" : ""}`}
                            onClick={(e) => handleUpvote(e, r.id)}
                            title="I've seen this too"
                          >
                            ↑ {ia.upvotes}
                          </button>
                          <button
                            className={`home-card-action-btn ${ia.rejected ? "rejected" : ""}`}
                            onClick={(e) => handleReject(e, r.id)}
                            title="This is false"
                          >
                            x {ia.rejections}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {visibleCount < tabFiltered.length && (
  <div className="home-scroll-hint">
    <button
      title="Load more"
      onClick={() => setVisibleCount((prev) => prev + 6)}
    >
      ↓
    </button>
  </div>
)}
          </div>

        </div>
      </div>
    </div>
  );
}

