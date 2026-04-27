import { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";


const API = "http://localhost:5001";

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60)    return "just now";
  if (diff < 3600)  return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  return `${Math.floor(diff / 86400)} days ago`;
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function statusPillClass(status) {
  if (!status) return "pending";
  const s = status.toLowerCase();
  if (s.includes("progress")) return "in-progress";
  if (s.includes("review") || s.includes("flagged")) return "under-review";
  if (s.includes("resolved")) return "resolved";
  return "pending";
}

function statusLabel(status) {
  if (!status || status === "pending") return "Pending";
  if (status === "flagged") return "Under review";
  if (status === "resolved") return "Resolved";
  if (status === "in_progress" || status === "in-progress") return "In progress";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function nearbyDotColor(category) {
  if (!category) return "#aaa";
  const c = category.toLowerCase();
  if (c.includes("waste") || c.includes("fly"))   return "#e24b4a";
  if (c.includes("traffic") || c.includes("road")) return "#ba7517";
  if (c.includes("infra"))                         return "#888";
  if (c.includes("environment"))                   return "#639922";
  if (c.includes("health"))                        return "#d45378";
  return "#378add";
}

function nearbyStatusClass(status) {
  if (!status) return "pending";
  const s = status.toLowerCase();
  if (s.includes("progress")) return "in-progress";
  if (s.includes("review") || s.includes("flagged")) return "under-review";
  if (s.includes("resolved")) return "resolved";
  return "pending";
}

const ACTIVITY_COLORS = {
  "Public Health":             "#e24b4a",
  "Waste & Cleanliness":       "#639922",
  "Traffic & Transport":       "#378add",
  "Community & Social Issues": "#7f77dd",
  "Infrastructure Issues":     "#888780",
  "Environment":               "#1d9e75",
  "Safety & Security":         "#d85a30",
  "Utilities & Services":      "#ba7517",
};

const TABS = ["All", "Pending", "Active", "Resolved"];

const CATEGORIES = [
  "All categories",
  "Traffic & Transport",
  "Safety & Security",
  "Environment",
  "Waste & Cleanliness",
  "Infrastructure Issues",
  "Public Health",
  "Weather & Natural Events",
  "Community & Social Issues",
  "Utilities & Services",
];

export default function Dashboard() {
  const navigate    = useNavigate();
  const user        = JSON.parse(localStorage.getItem("user") || "null");
  const token       = localStorage.getItem("token");
  const postcode    = user?.postcode || "";

  const [myReports,      setMyReports]      = useState([]);
  const [nearbyReports,  setNearbyReports]  = useState([]);
  const [activeTab,      setActiveTab]      = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [expandedId,     setExpandedId]     = useState(null);


const fetchMyReports = useCallback(async () => {
  try {
   

    const res = await axios.get(
      "http://localhost:5001/api/reports/my",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    setMyReports(res.data);
  } catch (err) {
    console.error(err);
  }
}, [token]);

  // Fetch Nearby Reports
const fetchNearbyReports = useCallback(async () => {
  if (!postcode) return;

  try {
    const res = await axios.get(
      `http://localhost:5001/api/reports/nearby-postcode`,
      {
        params: {
          postcode,
          radius: 1, // miles
        },
      }
    );

    setNearbyReports(res.data);
  } catch (err) {
    console.error(err);
  }
}, [postcode]);

useEffect(() => {
  const loadData = async () => {
    await fetchMyReports();
    await fetchNearbyReports();
  };

  loadData();
}, [fetchMyReports, fetchNearbyReports]);



  // ── Stats ──────────────────────────────────────────────────────────────
  const totalSubmitted = myReports.length;
  const resolved       = myReports.filter((r) => r.status === "resolved").length;
  const underReview    = myReports.filter((r) => !r.status || r.status === "pending" || r.status === "flagged").length;
  const communityVerifications = myReports.reduce((sum, r) => sum + (r.confirms || 0), 0);
  const resolutionRate = totalSubmitted > 0 ? Math.round((resolved / totalSubmitted) * 100) : 0;

  // ── Insights (derived from real data) ─────────────────────────────────
  const insights = useMemo(() => {
    const now   = new Date();
    const month = now.getMonth();
    const year  = now.getFullYear();
    const lastMonth = month === 0 ? 11 : month - 1;
    const lastYear  = month === 0 ? year - 1 : year;

    const thisMonthReports = nearbyReports.filter((r) => {
      const d = new Date(r.date || r.created_at);
      return d.getMonth() === month && d.getFullYear() === year;
    });
    const lastMonthReports = nearbyReports.filter((r) => {
      const d = new Date(r.date || r.created_at);
      return d.getMonth() === lastMonth && d.getFullYear() === lastYear;
    });

    const thisWaste = thisMonthReports.filter((r) => r.category?.toLowerCase().includes("waste")).length;
    const lastWaste = lastMonthReports.filter((r) => r.category?.toLowerCase().includes("waste")).length;
    const wasteUp   = thisWaste > lastWaste;
    const wastePct  = lastWaste > 0 ? Math.round(((thisWaste - lastWaste) / lastWaste) * 100) : 0;

    const thisResolved = myReports.filter((r) => {
      const d = new Date(r.created_at);
      return r.status === "resolved" && d.getMonth() === month;
    }).length;
    const lastResolved = myReports.filter((r) => {
      const d = new Date(r.created_at);
      return r.status === "resolved" && d.getMonth() === lastMonth;
    }).length;

    return { thisWaste, lastWaste, wasteUp, wastePct, thisResolved, lastResolved };
  }, [nearbyReports, myReports]);

  // ── Activity breakdown ─────────────────────────────────────────────────
  const activityBreakdown = useMemo(() => {
    const counts = {};
    myReports.forEach((r) => {
      if (r.category) counts[r.category] = (counts[r.category] || 0) + 1;
    });
    const max = Math.max(...Object.values(counts), 1);
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat, count]) => ({ cat, count, pct: Math.round((count / max) * 100) }));
  }, [myReports]);

  // ── Filtered reports ──────────────────────────────────────────────────
  const filteredReports = myReports.filter((r) => {
    const matchesTab =
      activeTab === "All" ||
      (activeTab === "Pending"  && (!r.status || r.status === "pending" || r.status === "flagged")) ||
      (activeTab === "Active"   && (r.status === "in_progress" || r.status === "in-progress")) ||
      (activeTab === "Resolved" && r.status === "resolved");
    const matchesCat =
      categoryFilter === "All categories" || r.category === categoryFilter;
    return matchesTab && matchesCat;
  });

  const handleDeleteReport = async (reportId) => {
  const confirmDelete = window.confirm("Are you sure you want to delete this report?");
  if (!confirmDelete) return;

  try {
    await axios.delete(`${API}/api/reports/${reportId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    // remove from UI instantly
    setMyReports((prev) => prev.filter((r) => r.id !== reportId));

    // close panel
    setExpandedId(null);
  } catch (err) {
    console.error(err);
    alert("Failed to delete report.");
  }
};

  const toggleExpand = (id) => setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="db">
      <Header />

      <div className="db-page-header">
        <h1>My dashboard</h1>
        <p>Track your reports and see what's happening in your area</p>
      </div>

      {/* ── Stats ── */}
      <div className="db-stats">
        <div className="db-stat">
          <div className="db-stat-label">Total submitted</div>
          <div className="db-stat-value">{totalSubmitted}</div>
          <div className="db-stat-sub">since joining</div>
        </div>
        <div className="db-stat">
          <div className="db-stat-label">Resolved</div>
          <div className="db-stat-value green">{resolved}</div>
          <div className="db-stat-sub green">{resolutionRate}% resolution rate</div>
        </div>
        <div className="db-stat">
          <div className="db-stat-label">Under review</div>
          <div className="db-stat-value">{underReview}</div>
          <div className="db-stat-sub">being looked at</div>
        </div>
        <div className="db-stat">
          <div className="db-stat-label">Community verifications</div>
          <div className="db-stat-value blue">{communityVerifications}</div>
          <div className="db-stat-sub">others confirmed your reports</div>
        </div>
      </div>

      {/* ── Insights ── */}
      <div className="db-insights-label">Insights &amp; suggestions for your area</div>
      <div className="db-insights">

        <div className="db-insight-card">
          <div className="db-insight-top">
            <div className="db-insight-icon" style={{ background: "#fdecea" }}>⚠️</div>
            <span className="db-insight-badge trending">Trending</span>
          </div>
          <div className="db-insight-title">
            Waste reports {insights.wasteUp ? "up" : "down"} {Math.abs(insights.wastePct)}% in {postcode?.split(" ")[0] || "your area"}
          </div>
          <div className="db-insight-body">
            There {insights.thisWaste === 1 ? "has" : "have"} been {insights.thisWaste} waste &amp; fly-tipping
            {insights.thisWaste === 1 ? " report" : " reports"} in your postcode district this month
            {insights.wasteUp ? " — higher than last month." : "."}
          </div>
          <div className="db-insight-bars">
            <div className="db-insight-bar-row">
              <span className="db-insight-bar-label">This month</span>
              <div className="db-insight-bar-track">
                <div className="db-insight-bar-fill" style={{ width: `${Math.min(insights.thisWaste * 10, 100)}%`, background: "#e24b4a" }} />
              </div>
              <span className="db-insight-bar-val">{insights.thisWaste}</span>
            </div>
            <div className="db-insight-bar-row">
              <span className="db-insight-bar-label">Last month</span>
              <div className="db-insight-bar-track">
                <div className="db-insight-bar-fill" style={{ width: `${Math.min(insights.lastWaste * 10, 100)}%`, background: "#ccc" }} />
              </div>
              <span className="db-insight-bar-val">{insights.lastWaste}</span>
            </div>
          </div>
          <button className="db-insight-btn" onClick={() => navigate("/")}>View waste reports near you</button>
        </div>

        <div className="db-insight-card">
          <div className="db-insight-top">
            <div className="db-insight-icon" style={{ background: "#e6f1fb" }}>📈</div>
            <span className="db-insight-badge insight">Insight</span>
          </div>
          <div className="db-insight-title">Reports in your area this month</div>
          <div className="db-insight-body">
            There {nearbyReports.length === 1 ? "is" : "are"} currently {nearbyReports.length} report{nearbyReports.length !== 1 ? "s" : ""} within 1 mile of your home postcode.
          </div>
          <div className="db-insight-bars">
            {["pending", "flagged", "resolved"].map((s) => {
              const count = nearbyReports.filter((r) => (r.status || "pending") === s).length;
              const colors = { pending: "#aaa", flagged: "#ba7517", resolved: "#639922" };
              const labels = { pending: "Pending", flagged: "Under review", resolved: "Resolved" };
              return (
                <div key={s} className="db-insight-bar-row">
                  <span className="db-insight-bar-label">{labels[s]}</span>
                  <div className="db-insight-bar-track">
                    <div className="db-insight-bar-fill" style={{ width: `${nearbyReports.length ? Math.round((count / nearbyReports.length) * 100) : 0}%`, background: colors[s] }} />
                  </div>
                  <span className="db-insight-bar-val">{count}</span>
                </div>
              );
            })}
          </div>
          <button className="db-insight-btn" onClick={() => navigate("/")}>See reports on map</button>
        </div>

        <div className="db-insight-card">
          <div className="db-insight-top">
            <div className="db-insight-icon" style={{ background: "#eaf3de" }}>✓</div>
            <span className="db-insight-badge good-news">Good news</span>
          </div>
          <div className="db-insight-title">Your report activity</div>
          <div className="db-insight-body">
            You've submitted {totalSubmitted} report{totalSubmitted !== 1 ? "s" : ""} so far.
            {resolved > 0 ? ` ${resolved} ${resolved === 1 ? "has" : "have"} been resolved.` : " Keep submitting to help your community."}
          </div>
          <div className="db-insight-bars">
            <div className="db-insight-bar-row">
              <span className="db-insight-bar-label">This month</span>
              <div className="db-insight-bar-track">
                <div className="db-insight-bar-fill" style={{ width: `${Math.min(insights.thisResolved * 20, 100)}%`, background: "#639922" }} />
              </div>
              <span className="db-insight-bar-val">{insights.thisResolved}</span>
            </div>
            <div className="db-insight-bar-row">
              <span className="db-insight-bar-label">Last month</span>
              <div className="db-insight-bar-track">
                <div className="db-insight-bar-fill" style={{ width: `${Math.min(insights.lastResolved * 20, 100)}%`, background: "#c0dd97" }} />
              </div>
              <span className="db-insight-bar-val">{insights.lastResolved}</span>
            </div>
          </div>
          <button className="db-insight-btn" onClick={() => setActiveTab("Resolved")}>View resolved reports</button>
        </div>

      </div>

      {/* ── Main grid ── */}
      <div className="db-main">

        {/* Reports panel */}
        <div className="db-reports-panel">
          <div className="db-reports-top">
            <span className="db-reports-title">My reports</span>
            <div className="db-tabs">
              {TABS.map((t) => (
                <button
                  key={t}
                  className={`db-tab ${activeTab === t ? "active" : ""}`}
                  onClick={() => setActiveTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <select
            className="db-cat-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>

          <table className="db-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Summary</th>
                <th>Category</th>
                <th>Status</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.length === 0 ? (
                <tr><td colSpan={6} className="db-empty">No reports found.</td></tr>
              ) : filteredReports.map((r) => (
                <>
                  <tr key={r.id}>
                    <td className="db-id">{r.id}</td>
                    <td style={{ maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.title || r.description}
                    </td>
                    <td style={{ color: "#666", maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.category}
                    </td>
                    <td>
                      <span className={`db-status-pill ${statusPillClass(r.status)}`}>
                        {statusLabel(r.status)}
                      </span>
                    </td>
                    <td className="db-date-cell">{formatDate(r.date)}</td>
                    <td>
                      <button className="db-view-btn" onClick={() => toggleExpand(r.id)}>
                        {expandedId === r.id ? "Close" : "View"}
                      </button>
                    </td>
                  </tr>

                  {expandedId === r.id && (
                    <tr key={`${r.id}-detail`}>
                      <td colSpan={6} style={{ padding: 0 }}>
                        <div className="db-report-detail">
                          <div className="db-detail-inner">
                            {r.image ? (
                              <img
                                src={`${API}/uploads/${r.image}`}
                                alt="report"
                                className="db-detail-img"
                              />
                            ) : (
                              <div className="db-detail-no-img">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                                  <rect x="3" y="5" width="18" height="14" rx="2" stroke="#ccc" strokeWidth="1.5"/>
                                  <circle cx="8.5" cy="10.5" r="1.5" fill="#ccc"/>
                                  <path d="M3 16l5-4 4 3.5 3-2.5 6 5" stroke="#ccc" strokeWidth="1.5" strokeLinejoin="round"/>
                                </svg>
                                No photo
                              </div>
                            )}
                            <div className="db-detail-rows">
                              <div className="db-detail-row">
                                <span className="db-detail-key">Location</span>
                                <span className="db-detail-val">{r.address?.split(",").slice(0, 2).join(",") || "—"}</span>
                              </div>
                              <div className="db-detail-row">
                                <span className="db-detail-key">Category</span>
                                <span className="db-detail-val">{r.category}</span>
                              </div>
                              <div className="db-detail-row">
                                <span className="db-detail-key">Severity</span>
                                <span className={`db-detail-val ${r.severity === "High" ? "" : r.severity === "Medium" ? "amber" : "green"}`}>
                                  {r.severity || "—"}
                                </span>
                              </div>
                              <div className="db-detail-row">
                                <span className="db-detail-key">Verifications</span>
                                <span className="db-detail-val">{r.confirms || 0} confirmed</span>
                              </div>
                              <div className="db-detail-row">
                                <span className="db-detail-key">Submitted</span>
                                <span className="db-detail-val">{formatDate(r.date)}</span>
                              </div>
                            </div>
                          </div>
                          {r.admin_note && (
                            <div className="db-admin-update">
                              Admin update · {r.admin_note}
                            </div>
                          )}
                         <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
  <button
    className="db-detail-close"
    onClick={() => setExpandedId(null)}
  >
    Close
  </button>

  <button
    className="db-delete-btn"
    onClick={() => handleDeleteReport(r.id)}
  >
    Delete
  </button>
</div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── Sidebar ── */}
        <div className="db-sidebar">

          {/* Near your home */}
          <div className="db-sidebar-card">
            <div className="db-sidebar-card-header">
              <div>
                <h3>Near your home</h3>
                <div className="db-sub">{postcode || "No postcode set"} — reports within 1 mile</div>
              </div>
              <button className="db-change-btn">Change</button>
            </div>
            {nearbyReports.length === 0 ? (
              <p style={{ fontSize: 13, color: "#bbb" }}>No nearby reports at the moment.</p>
            ) : nearbyReports.slice(0, 6).map((r) => (
              <div key={r.id} className="db-nearby-item">
                <div className="db-nearby-dot" style={{ background: nearbyDotColor(r.category) }} />
                <div className="db-nearby-content">
                  <div className="db-nearby-title">{r.title}</div>
                  <div className="db-nearby-meta">
                    {r.category} · {timeAgo(r.date || r.created_at)} ·{" "}
                    <span className={`db-nearby-status ${nearbyStatusClass(r.status)}`}>
                      {statusLabel(r.status)}
                    </span>
                  </div>
                </div>
                <div className="db-nearby-dist">
                  {r.distance ? `${(r.distance / 1609).toFixed(2)}mi` : ""}
                </div>
              </div>
            ))}
          </div>

          {/* Activity breakdown */}
          <div className="db-sidebar-card">
            <h3 style={{ marginBottom: 14 }}>Your activity breakdown</h3>
            {activityBreakdown.length === 0 ? (
              <p style={{ fontSize: 13, color: "#bbb" }}>No reports yet.</p>
            ) : activityBreakdown.map(({ cat, count, pct }) => (
              <div key={cat} className="db-activity-row">
                <span className="db-activity-label">{cat.split(" ")[0]}</span>
                <div className="db-activity-track">
                  <div
                    className="db-activity-fill"
                    style={{ width: `${pct}%`, background: ACTIVITY_COLORS[cat] || "#aaa" }}
                  />
                </div>
                <span className="db-activity-count">{count}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}