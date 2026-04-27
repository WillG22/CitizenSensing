// import { useEffect, useState } from "react";
// import axios from "axios";
// import AdminHeader from "../components/AdminHeader";
// import Map from "../components/Map"; // Your Map Component


// function AdminHome() {
//   const [reports, setReports] = useState([]);
//   const userRaw = localStorage.getItem("user");
//   const user = userRaw ? JSON.parse(userRaw) : null;
// const [showAlert, setShowAlert] = useState(true);
// const [users, setUsers] = useState([]);

// const recentHighSeverity = reports.filter((r) => {
//   if (!r.created_at) return false;

//   const created = new Date(r.created_at);
//   const now = new Date();
//   const diffHours = (now - created) / (1000 * 60 * 60);

//   return r.severity === "High" && diffHours <= 24;
// });

// const showSpike = recentHighSeverity.length >= 3;


//   const fetchReports = async () => {
//     try {
//       const res = await axios.get("http://localhost:5001/api/reports");
//       setReports(res.data);
//     } catch (err) { console.error(err); }
//   };


// const fetchUsers = async () => {
//   try {
//     const res = await axios.get("http://localhost:5001/api/users/recent");
//     setUsers(res.data);
//   } catch (err) {
//     console.error(err);
//   }
// };

// useEffect(() => {
//   fetchReports();
//   fetchUsers();
// }, []);

//   const today = new Date().toLocaleDateString("en-GB", {
//     weekday: "long", day: "numeric", month: "long", year: "numeric",
//   });

// const pendingReports = reports.filter(
//   (r) => r.status === "Pending" || r.status === "Under review"
// );

// const oldestPending = pendingReports.reduce((oldest, r) => {
//   if (!r.created_at) return oldest;
//   if (!oldest) return r;

//   return new Date(r.created_at) < new Date(oldest.created_at)
//     ? r
//     : oldest;
// }, null);

// const oldestDays = oldestPending
//   ? Math.floor(
//       (new Date() - new Date(oldestPending.created_at)) /
//         (1000 * 60 * 60 * 24)
//     )
//   : 0;

// const priorityReports = [...reports].sort((a, b) => {
//   const severityOrder = { High: 3, Medium: 2, Low: 1 };
// console.log("REPORT TIMES:", reports.map(r => r.created_at));
// console.log("USER TIMES:", users.map(u => u.created_at));
//   return (
//     (severityOrder[b.severity] || 0) -
//       (severityOrder[a.severity] || 0) ||
//     new Date(b.created_at) - new Date(a.created_at)
//   );
// });

// const hotspots = {};

// reports.forEach((r) => {
//   if (!r.address) return;

//   const area = r.address.split(",")[0]; // simple area extraction

//   if (!hotspots[area]) {
//     hotspots[area] = { count: 0, categories: {} };
//   }

//   hotspots[area].count++;

//   hotspots[area].categories[r.category] =
//     (hotspots[area].categories[r.category] || 0) + 1;
// });

// const hotspotList = Object.entries(hotspots)
//   .map(([area, data]) => ({
//     area,
//     count: data.count,
//     topCategory: Object.entries(data.categories).sort(
//       (a, b) => b[1] - a[1]
//     )[0]?.[0],
//   }))
//   .sort((a, b) => b.count - a.count);

// const activityFeed = [
//   // Reports
//   ...reports.map((r) => ({
//     type: "report",
//     text: `New report: ${r.title}`,
//     time: r.created_at,
//   })),

//   // Users
//   ...users.map((u) => ({
//     type: "user",
//     text: `New user registered — ${u.email}`,
//     time: u.created_at,
//   })),
// ];
// // Sort by newest first
// activityFeed.sort((a, b) => new Date(b.time) - new Date(a.time));

// // Limit
// const recentActivity = activityFeed.slice(0, 5);

//   return (
//     <div className="admin-layout">
//       <AdminHeader />
      
//       <main className="admin-main">
//         <div className="admin-title">
//           <h1 >Good morning, Admin</h1>
//           <p >{today} — here’s what needs your attention</p>
//         </div>

//         {/* Urgent Alert */}
//         {showSpike && showAlert && (
//   <div className="urgent-banner">
//     <div>
//       <strong>⚠️ Urgent:</strong> {recentHighSeverity.length} high severity reports in last 24h
//       <span
//         onClick={() => setStatusFilter?.("Pending")}
//         style={{ textDecoration: "underline", marginLeft: "10px", cursor: "pointer" }}
//       >
//         Review now →
//       </span>
//     </div>

//     <button onClick={() => setShowAlert(false)}>Dismiss</button>
//   </div>
// )}

//         {/* 4 KPI Cards */}
//         <div className="stats-grid">
//           <div className="stat-card">
//             <p>Total reports</p>
//             <h2>{reports.length}</h2>
//             <p style={{ color: '#10b981' }}>+12 since yesterday</p>
//           </div>
//           <div className="stat-card">
//           <h2 style={{ color: '#d97706' }}>{pendingReports.length}</h2>
// <p>oldest is {oldestDays} days ago</p>
//           </div>
//           <div className="stat-card">
//             <p>Registered users</p>
//             <h2>1,047</h2>
//             <p>+4 today</p>
//           </div>
//           <div className="stat-card">
//             <p>Avg resolution time</p>
//             <h2>6d</h2>
//             <p style={{ color: '#10b981' }}>2 days faster</p>
//           </div>
//         </div>

//         {/* 3-Column Dashboard Body */}
//         <div className="dashboard-grid">
          
//           {/* Column 1: Priority Queue */}
//           <section className="panel">
//             <div className="panel-header">
//               <h3>Priority queue</h3>
//               <button className="view-all-btn">View all</button>
//             </div>
//             <table className="data-table">
//               <thead>
//                 <tr><th>Report</th><th>Category</th><th>Severity</th></tr>
//               </thead>
//               <tbody>
//          {priorityReports.slice(0, 5).map(r => (
//                   <tr key={r.id}>
//                     <td>{r.title || "Fly-tipping..."}</td>
//                     <td>{r.category?.substring(0, 5)}...</td>
//                     <td><span className={`badge ${r.severity === 'High' ? 'high' : 'med'}`}>{r.severity || 'High'}</span></td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </section>

//           {/* Column 2: Hotspots & Real-time Map */}
//           <section className="panel">
//             <div className="panel-header">
//               <h3>Report hotspots</h3>
//               <button className="view-all-btn">Open map</button>
//             </div>
//             <div className="map-panel-container">
//               <Map 
//                 reports={reports} 
//                 zoom={11} 
//                 style={{ height: '100%', width: '100%' }}
//                 showUserMarker={false}
//               />
//             </div>
//             <div className="hotspot-list">
//              {hotspotList.slice(0, 3).map((h, i) => (
//   <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0" }}>
//     <div>
//       <strong>{h.area}</strong>
//       <br />
//       <small>Mostly {h.topCategory}</small>
//     </div>
//     <div style={{ color: "#ef4444", fontWeight: "bold" }}>
//       {h.count} reports
//     </div>
//   </div>
// ))}
//             </div>
//           </section>

//           {/* Column 3: Activity & Users */}
//           <section className="panel">
//             <h3>Live activity</h3>
//             <div style={{ marginTop: '15px' }}>
//        {recentActivity.map((a, i) => (
//   <div key={i} className="activity-item">

//     <div
//       className="dot"
//       style={{
//         background:
//           a.type === "user"
//             ? "#3b82f6"   // blue
//             : "#ef4444",  // red
//       }}
//     ></div>

//     <div>
//       <p>{a.text}</p>
//       <small>{new Date(a.time).toLocaleTimeString()}</small>
//     </div>

//   </div>
// ))}
             
//             </div>
//           </section>

//         </div>
//       </main>
//     </div>
//   );
// }

// export default AdminHome;

import { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";


// ── Replace with your actual admin Header component ──────────────────────────
import AdminHeader from "../components/AdminHeader";

const API = "http://localhost:5001";

// ── Helpers ──────────────────────────────────────────────────────────────────
function parseDate(str) {
  if (!str) return new Date(0);
  if (typeof str === "string" && /^\d{4}-\d{2}-\d{2}$/.test(str.slice(0, 10))) {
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

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function dateString() {
  return new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function sevClass(s)    { return s ? s.toLowerCase() : "medium"; }
function statusClass(s) {
  if (!s || s === "pending") return "pending";
  if (s === "flagged")       return "flagged";
  if (s === "resolved")      return "resolved";
  if (s === "in_progress" || s === "in-progress") return "in-progress";
  return "pending";
}
function statusLabel(s) {
  const map = { pending: "Pending", flagged: "Flagged", resolved: "Resolved", in_progress: "In prog.", "in-progress": "In prog." };
  return map[s] || (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Pending");
}

function areaFromAddress(address) {
  if (!address) return "—";
  const parts = address.split(",").map((s) => s.trim()).filter(Boolean);
  const pcIdx = parts.findIndex((p) => /[A-Z]{1,2}\d{1,2}\s*\d[A-Z]{2}/i.test(p));
  if (pcIdx > 0) return parts[pcIdx - 1];
  if (parts.length >= 3) return parts[parts.length - 3];
  return parts[0] || "—";
}

function avatarProps(name = "") {
  const parts    = name.trim().split(/\s+/);
  const initials = parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0]?.[0] || "?").toUpperCase();
  const COLOURS  = [
    { bg: "#e6f1fb", color: "#185fa5" }, { bg: "#eaf3de", color: "#2e6b0a" },
    { bg: "#faeeda", color: "#854f0b" }, { bg: "#fdecea", color: "#c0392b" },
    { bg: "#f0edf9", color: "#534ab7" }, { bg: "#e1f5ee", color: "#0f6e56" },
  ];
  let hash = 0;
  for (const c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash);
  return { initials: initials.toUpperCase(), ...COLOURS[Math.abs(hash) % COLOURS.length] };
}

const CAT_COLOURS = {
  "Traffic & Transport": "#378add", "Waste & Cleanliness": "#639922",
  "Infrastructure Issues": "#7f77dd", "Environment": "#1d9e75",
  "Safety & Security": "#e24b4a", "Public Health": "#d45378",
  "Weather & Natural Events": "#ba7517", "Community & Social Issues": "#888780",
  "Utilities & Services": "#ef9f27",
};

function buildActivityFeed(reports, users) {
  const events = [];
  reports.filter((r) => r.status === "flagged").slice(0, 2).forEach((r) =>
    events.push({ dot: "red", text: `Report #${r.id} flagged as spam`, time: r.updated_at || r.created_at || r.date }));
  reports.filter((r) => r.status === "resolved" && r.resolved_at)
    .sort((a, b) => new Date(b.resolved_at) - new Date(a.resolved_at)).slice(0, 2)
    .forEach((r) => events.push({ dot: "green", text: `Report #${r.id} marked as resolved`, time: r.resolved_at }));
  users.slice(0, 2).forEach((u) =>
    events.push({ dot: "blue", text: `New user registered — ${u.email}`, time: u.created_at }));
  reports.filter((r) => r.severity?.toLowerCase() === "high" && (!r.status || r.status === "pending")).slice(0, 2)
    .forEach((r) => events.push({ dot: "amber", text: `Report #${r.id} escalated for review`, time: r.created_at || r.date }));
  return events.filter((e) => e.time).sort((a, b) => parseDate(b.time) - parseDate(a.time)).slice(0, 6);
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function AdminHome() {
  const navigate        = useNavigate();
  const user            = JSON.parse(localStorage.getItem("user") || "null");
  const token           = localStorage.getItem("token");
  const [reports,       setReports]         = useState([]);
  const [users,         setUsers]           = useState([]);
  const [loading,       setLoading]         = useState(true);
  const [alertDismissed,setAlertDismissed]  = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, uRes] = await Promise.all([
        axios.get(`${API}/api/reports`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/api/users`,   { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setReports(rRes.data);
      setUsers(uRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);
  const yesterday = useMemo(() => { const d = new Date(); d.setDate(d.getDate()-1); d.setHours(0,0,0,0); return d; }, []);

  const pending         = useMemo(() => reports.filter((r) => !r.status || r.status === "pending"), [reports]);
  const flagged         = useMemo(() => reports.filter((r) => r.status === "flagged"), [reports]);
  const resolvedToday   = useMemo(() => reports.filter((r) => r.status === "resolved" && r.resolved_at && parseDate(r.resolved_at) >= today), [reports, today]);
  const newUsersToday   = useMemo(() => users.filter((u) => parseDate(u.created_at) >= today), [users, today]);
  const reportsYesterday = useMemo(() => reports.filter((r) => { const d = parseDate(r.created_at || r.date); return d >= yesterday && d < today; }).length, [reports, today, yesterday]);

  const avgResTime = useMemo(() => {
    const times = reports.filter((r) => r.status === "resolved" && r.resolved_at)
      .map((r) => (parseDate(r.resolved_at) - parseDate(r.created_at || r.date)) / 86400000)
      .filter((t) => t > 0 && t < 365);
    return times.length > 0 ? Math.round(times.reduce((a,b)=>a+b,0)/times.length) : null;
  }, [reports]);

  const oldestPendingDays = useMemo(() => {
    if (pending.length === 0) return 0;
    const oldest = pending.reduce((a,b) => parseDate(a.created_at||a.date) < parseDate(b.created_at||b.date) ? a : b);
    return Math.floor((Date.now() - parseDate(oldest.created_at || oldest.date)) / 86400000);
  }, [pending]);

  const priorityQueue = useMemo(() => {
    const sevOrder = { high: 0, medium: 1, low: 2 };
    return [...reports].filter((r) => r.status !== "resolved")
      .sort((a, b) => {
        const as = sevOrder[a.severity?.toLowerCase()] ?? 1;
        const bs = sevOrder[b.severity?.toLowerCase()] ?? 1;
        if (as !== bs) return as - bs;
        if (a.status === "flagged" && b.status !== "flagged") return -1;
        if (b.status === "flagged" && a.status !== "flagged") return 1;
        return parseDate(b.created_at||b.date) - parseDate(a.created_at||a.date);
      }).slice(0, 5);
  }, [reports]);

  const hotspots = useMemo(() => {
    const districts = {};
    reports.forEach((r) => {
      if (!r.address) return;
      const match = r.address.match(/([A-Z]{1,2}\d{1,2})(?:\s*\d[A-Z]{2})?/i);
      if (!match) return;
      const district = match[1].toUpperCase();
      if (!districts[district]) districts[district] = { count: 0, cats: {}, sampleAddress: r.address };
      districts[district].count++;
      if (r.category) districts[district].cats[r.category] = (districts[district].cats[r.category]||0) + 1;
    });
    const maxCount = Math.max(...Object.values(districts).map((d) => d.count), 1);
    return Object.entries(districts).sort((a,b)=>b[1].count-a[1].count).slice(0,3).map(([district, data]) => {
      const topCat = Object.entries(data.cats).sort((a,b)=>b[1]-a[1])[0]?.[0] || "—";
      return { district, area: areaFromAddress(data.sampleAddress), topCat, count: data.count, pct: Math.round((data.count/maxCount)*100), color: CAT_COLOURS[topCat] || "#b4b2a9" };
    });
  }, [reports]);

  const activityFeed = useMemo(() => buildActivityFeed(reports, users), [reports, users]);

  const alert = useMemo(() => {
    const twoHoursAgo = new Date(Date.now() - 2*3600*1000);
    const recent = reports.filter((r) => r.severity?.toLowerCase() === "high" && parseDate(r.created_at||r.date) >= twoHoursAgo);
    if (recent.length < 2) return null;
    const pcs = {};
    recent.forEach((r) => { const m = r.address?.match(/([A-Z]{1,2}\d{1,2})/i); if (m) pcs[m[1].toUpperCase()] = (pcs[m[1].toUpperCase()]||0)+1; });
    const topPc = Object.entries(pcs).sort((a,b)=>b[1]-a[1])[0]?.[0] || "";
    const catCounts = {};
    recent.forEach((r) => { if (r.category) catCounts[r.category] = (catCounts[r.category]||0)+1; });
    const topCat = Object.entries(catCounts).sort((a,b)=>b[1]-a[1])[0]?.[0] || "high severity";
    return { text: `Urgent: ${recent.length} reports flagged as high severity${topPc ? ` in ${topPc}` : ""} in the last 2 hours — possible ${topCat.toLowerCase()} spike.` };
  }, [reports]);

  const Sk = ({ w, h }) => <div className="ah-skeleton" style={{ width: w, height: h }} />;

  const actionCards = [
    { icon: "⚠️", bg: "#faeeda", label: "Pending reports",  sub: loading ? "—" : `${pending.length} awaiting review`,  onClick: () => navigate("/admin/reports") },
    { icon: "🚩", bg: "#fdecea", label: "Flagged content",   sub: loading ? "—" : `${flagged.length} need action`,       onClick: () => navigate("/admin/reports") },
    { icon: "👤", bg: "#e6f1fb", label: "New users",         sub: loading ? "—" : `${newUsersToday.length} joined today`, onClick: () => navigate("/admin/users")   },
    { icon: "✓",  bg: "#eaf3de", label: "Resolved today",    sub: loading ? "—" : `${resolvedToday.length} closed out`,  onClick: () => navigate("/admin/reports") },
  ];

  return (
    <div className="ah">
      <AdminHeader />
      <div className="ah-inner">

        <div className="ah-page-header">
          <h1>{greeting()}{user?.name ? `, ${user.name}` : ", Admin"}</h1>
          <p>{dateString()} — here's what needs your attention</p>
        </div>

        {alert && !alertDismissed && (
          <div className="ah-alert">
            <div className="ah-alert-left">
              <div className="ah-alert-icon">⚠</div>
              <div>
                <div className="ah-alert-text">{alert.text}</div>
                <span className="ah-alert-link" onClick={() => navigate("/admin/reports")}>Review now →</span>
              </div>
            </div>
            <button className="ah-dismiss-btn" onClick={() => setAlertDismissed(true)}>Dismiss</button>
          </div>
        )}

        <div className="ah-action-grid">
          {actionCards.map((c) => (
            <div key={c.label} className="ah-action-card" onClick={c.onClick}>
              <div className="ah-action-icon" style={{ background: c.bg }}>{c.icon}</div>
              <div>
                <div className="ah-action-label">{c.label}</div>
                <div className="ah-action-sub">{c.sub}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="ah-stat-grid">
          <div className="ah-stat-card">
            <div className="ah-stat-label">Total reports</div>
            {loading ? <Sk w="50%" h={28} /> : <div className="ah-stat-value">{reports.length}</div>}
            <div className={`ah-stat-sub ${reportsYesterday > 0 ? "green" : ""}`}>{!loading && `+${reportsYesterday} since yesterday`}</div>
            <span className="ah-stat-link" onClick={() => navigate("/admin/reports")}>View all reports →</span>
          </div>

          <div className="ah-stat-card">
            <div className="ah-stat-label">Pending review</div>
            {loading ? <Sk w="40%" h={28} /> : <div className="ah-stat-value amber">{pending.length}</div>}
            <div className="ah-stat-sub">{!loading && (oldestPendingDays > 0 ? `oldest is ${oldestPendingDays} days ago` : "all up to date")}</div>
            <span className="ah-stat-link" onClick={() => navigate("/admin/reports")}>Review queue →</span>
          </div>

          <div className="ah-stat-card">
            <div className="ah-stat-label">Registered users</div>
            {loading ? <Sk w="50%" h={28} /> : <div className="ah-stat-value">{users.length.toLocaleString()}</div>}
            <div className={`ah-stat-sub ${newUsersToday.length > 0 ? "green" : ""}`}>{!loading && `+${newUsersToday.length} today`}</div>
            <span className="ah-stat-link" onClick={() => navigate("/admin/users")}>Manage users →</span>
          </div>

          <div className="ah-stat-card">
            <div className="ah-stat-label">Avg resolution time</div>
            {loading ? <Sk w="40%" h={28} /> : (
              <div className="ah-stat-value">{avgResTime != null ? <>{avgResTime}<span style={{ fontSize: 16 }}>d</span></> : "—"}</div>
            )}
            <div className="ah-stat-sub" style={{ color: "#2e6b0a" }}>{!loading && (avgResTime != null ? "tracked from resolved reports" : "no resolved reports yet")}</div>
            <span className="ah-stat-link" onClick={() => navigate("/admin/dashboard")}>View dashboard →</span>
          </div>
        </div>

        <div className="ah-main">

          {/* Priority queue */}
          <div className="ah-card">
            <div className="ah-card-header">
              <span className="ah-card-title">Priority queue</span>
              <button className="ah-view-all-btn" onClick={() => navigate("/admin/reports")}>View all →</button>
            </div>
            <table className="ah-queue-table">
              <thead>
                <tr><th>Report</th><th>Category</th><th>Severity</th><th>Status</th></tr>
              </thead>
              <tbody>
                {loading
                  ? Array(5).fill(null).map((_,i) => (
                    <tr key={i}>{Array(4).fill(null).map((_,j) => <td key={j}><div className="ah-skeleton" style={{ height:12, borderRadius:4 }} /></td>)}</tr>
                  ))
                  : priorityQueue.length === 0
                  ? <tr><td colSpan={4} style={{ textAlign:"center", padding:"24px", color:"#bbb", fontSize:13 }}>No reports needing action.</td></tr>
                  : priorityQueue.map((r) => (
                    <tr key={r.id} onClick={() => navigate("/admin/reports")}>
                      <td><span className="ah-queue-title">{r.title}</span></td>
                      <td><span className="ah-queue-cat">{r.category}</span></td>
                      <td><span className={`ah-sev ${sevClass(r.severity)}`}>{r.severity || "Med"}</span></td>
                      <td><span className={`ah-status ${statusClass(r.status)}`}>{statusLabel(r.status)}</span></td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>

          {/* Hotspots */}
          <div className="ah-middle">
            <div className="ah-card">
              <div className="ah-card-header">
                <span className="ah-card-title">Report hotspots</span>
                <button className="ah-open-map-btn" onClick={() => navigate("/admin/map")}>Open map →</button>
              </div>
              <div className="ah-map-placeholder">Heatmap loads here</div>
              {loading
                ? <div style={{ padding:14 }}><Sk w="100%" h={60} /></div>
                : hotspots.length === 0
                ? <div style={{ padding:"14px 16px", fontSize:13, color:"#bbb" }}>No location data yet.</div>
                : hotspots.map((h, i) => (
                  <div key={h.district} className="ah-hotspot-row">
                    <div className="ah-hotspot-num">{i+1}</div>
                    <div className="ah-hotspot-info">
                      <div className="ah-hotspot-name">{h.district} — {h.area}</div>
                      <div className="ah-hotspot-cat">{h.topCat}</div>
                    </div>
                    <div className="ah-hotspot-bar-wrap">
                      <div className="ah-hotspot-track">
                        <div className="ah-hotspot-fill" style={{ width:`${h.pct}%`, background:h.color }} />
                      </div>
                      <div className="ah-hotspot-count">{h.count} reports</div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>

          {/* Activity + new users */}
          <div className="ah-right">
            <div className="ah-card">
              <div className="ah-card-header"><span className="ah-card-title">Live activity</span></div>
              {loading
                ? <div style={{ padding:14 }}><Sk w="100%" h={80} /></div>
                : activityFeed.length === 0
                ? <div style={{ padding:"16px 14px", fontSize:13, color:"#bbb" }}>No recent activity.</div>
                : activityFeed.map((a,i) => (
                  <div key={i} className="ah-activity-item">
                    <div className="ah-activity-left">
                      <div className={`ah-activity-dot ${a.dot}`} />
                      <div className="ah-activity-text">{a.text}</div>
                    </div>
                    <div className="ah-activity-time">{timeAgo(a.time)}</div>
                  </div>
                ))
              }
            </div>

            <div className="ah-card">
              <div className="ah-card-header">
                <span className="ah-card-title">New users today</span>
                <button className="ah-view-all-btn" onClick={() => navigate("/admin/users")}>Manage all →</button>
              </div>
              {loading
                ? <div style={{ padding:14 }}><Sk w="100%" h={80} /></div>
                : newUsersToday.length === 0
                ? <div style={{ padding:"16px 14px", fontSize:13, color:"#bbb" }}>No new users today.</div>
                : newUsersToday.slice(0,5).map((u) => {
                  const av = avatarProps(u.name || u.email || "?");
                  return (
                    <div key={u.id} className="ah-user-item">
                      <div className="ah-user-avatar" style={{ background:av.bg, color:av.color }}>{av.initials}</div>
                      <div className="ah-user-info">
                        <div className="ah-user-name">{u.name || u.email}</div>
                        <div className="ah-user-meta">Joined {timeAgo(u.created_at)} · {u.report_count || 0} reports</div>
                      </div>
                      <span className="ah-user-badge">New</span>
                    </div>
                  );
                })
              }
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}