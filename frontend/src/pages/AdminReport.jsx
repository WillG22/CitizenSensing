import { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";


// ── Replace with your actual admin Header component ──────────────────────────
import AdminHeader from "../components/AdminHeader";

const API        = "http://localhost:5001";
const PAGE_SIZE  = 10;

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(str) {
  if (!str) return "—";
  return new Date(str).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" });
}

function timeAgo(str) {
  const diff = Math.floor((Date.now() - new Date(str)) / 1000);
  if (diff < 60)    return "just now";
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function statusPillClass(s) {
  if (!s || s === "pending")              return "pending";
  if (s === "flagged")                    return "flagged";
  if (s === "resolved")                   return "resolved";
  if (s === "in_progress" || s === "in-progress") return "in-progress";
  if (s === "under_review")              return "under-review";
  return "pending";
}

function statusLabel(s) {
  const map = {
    pending:      "Pending",
    flagged:      "Flagged",
    resolved:     "Resolved",
    in_progress:  "In progress",
    "in-progress":"In progress",
    under_review: "Under review",
  };
  return map[s] || (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Pending");
}

const STATUS_OPTIONS = ["pending", "flagged", "under_review", "in_progress", "resolved"];

const CATEGORIES = [
  "Traffic & Transport", "Safety & Security", "Environment",
  "Waste & Cleanliness", "Infrastructure Issues", "Public Health",
  "Weather & Natural Events", "Community & Social Issues", "Utilities & Services",
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function AdminReports() {
  const token = localStorage.getItem("token");

  const [reports, setReports]         = useState([]);
  const [loading, setLoading]         = useState(true);

  // Filters
  const [search,          setSearch]          = useState("");
  const [catFilter,       setCatFilter]       = useState("all");
  const [sevFilter,       setSevFilter]       = useState("all");
  const [statusFilter,    setStatusFilter]    = useState("all");
  const [dateFilter,      setDateFilter]      = useState("all");
//   const [sortBy,          setSortBy]          = useState("newest");
  const [sortCol,         setSortCol]         = useState("created_at");
  const [sortDir,         setSortDir]         = useState("desc");

  // Selection
  const [selected,        setSelected]        = useState(new Set());
  const [selectedReport,  setSelectedReport]  = useState(null);

  // Pagination
  const [page,            setPage]            = useState(1);

  // Detail panel
  const [newStatus,       setNewStatus]       = useState("");
  const [adminNote,       setAdminNote]       = useState("");
  const [saveSuccess,     setSaveSuccess]     = useState(false);

  // ── Fetch ───────────────────────────────────────────────────────────────
  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/reports`, {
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

  // When a report is selected, pre-fill the admin panel
  useEffect(() => {
    if (selectedReport) {
      setNewStatus(selectedReport.status || "pending");
      setAdminNote(selectedReport.admin_note || "");
      setSaveSuccess(false);
    }
  }, [selectedReport]);

  // ── Filtering + sorting ─────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const now    = new Date();
    let results  = reports.filter((r) => {
      const q = search.toLowerCase();
      if (q && !(
        r.title?.toLowerCase().includes(q)    ||
        r.address?.toLowerCase().includes(q)  ||
        String(r.user_id).includes(q)
      )) return false;

      if (catFilter !== "all"    && r.category !== catFilter)                return false;
      if (sevFilter !== "all"    && r.severity?.toLowerCase() !== sevFilter) return false;
      if (statusFilter !== "all" && (r.status || "pending") !== statusFilter) return false;

      if (dateFilter !== "all") {
        const d      = new Date(r.created_at || r.date);
        const cutoff = new Date();
        if (dateFilter === "24h")    cutoff.setDate(now.getDate() - 1);
        if (dateFilter === "7d")     cutoff.setDate(now.getDate() - 7);
        if (dateFilter === "month")  cutoff.setMonth(now.getMonth() - 1);
        if (d < cutoff) return false;
      }

      return true;
    });

    results.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortCol === "created_at") return dir * (new Date(a.created_at) - new Date(b.created_at));
      if (sortCol === "title")      return dir * (a.title || "").localeCompare(b.title || "");
     if (sortCol === "verification") {
  return dir * ((a.confirms - a.rejections) - (b.confirms - b.rejections));
}
      return 0;
    });

    return results;
  }, [reports, search, catFilter, sevFilter, statusFilter, dateFilter, sortCol, sortDir]);

  // ── Stats ───────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    all:     reports.length,
    pending: reports.filter((r) => !r.status || r.status === "pending").length,
    flagged: reports.filter((r) => r.status === "flagged").length,
    resolved:reports.filter((r) => r.status === "resolved").length,
  }), [reports]);

  // ── Pagination ──────────────────────────────────────────────────────────
  const totalPages   = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated    = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const allChecked   = paginated.length > 0 && paginated.every((r) => selected.has(r.id));

  const toggleSort = (col) => {
    if (sortCol === col) setSortDir((d) => d === "asc" ? "desc" : "asc");
    else { setSortCol(col); setSortDir("desc"); }
    setPage(1);
  };

  const toggleAll = () => {
    if (allChecked) {
      setSelected((prev) => { const n = new Set(prev); paginated.forEach((r) => n.delete(r.id)); return n; });
    } else {
      setSelected((prev) => { const n = new Set(prev); paginated.forEach((r) => n.add(r.id)); return n; });
    }
  };

  const toggleOne = (id) => {
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  // ── Bulk actions ────────────────────────────────────────────────────────
  const bulkUpdateStatus = async (status) => {
    try {
      await Promise.all([...selected].map((id) =>
        axios.patch(`${API}/api/reports/${id}`, { status }, {
          headers: { Authorization: `Bearer ${token}` },
        })
      ));
      setSelected(new Set());
      fetchReports();
    } catch (err) { console.error(err); }
  };

  const bulkDelete = async () => {
    if (!window.confirm(`Delete ${selected.size} report(s)? This cannot be undone.`)) return;
    try {
      await Promise.all([...selected].map((id) =>
        axios.delete(`${API}/api/reports/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      ));
      setSelected(new Set());
      setSelectedReport(null);
      fetchReports();
    } catch (err) { console.error(err); }
  };

  // ── Save report changes ─────────────────────────────────────────────────
//   const handleSave = async () => {
//     try {
//       await axios.patch(
//         `${API}/api/reports/${selectedReport.id}`,
//         { status: newStatus, admin_note: adminNote },
//         { headers: { Authorization: `Bearer ${token}` } }
//       );
//       setSaveSuccess(true);
//       fetchReports();
//       setTimeout(() => setSaveSuccess(false), 3000);
//     } catch (err) { console.error(err); }
//   };

const handleSave = async () => {
  try {
    console.log("SENDING:", {
      id: selectedReport.id,
      status: newStatus,
      admin_note: adminNote
    });

    const res = await axios.patch(
      `${API}/api/reports/${selectedReport.id}`,
     { status: newStatus || null, admin_note: adminNote || null },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("RESPONSE:", res.data);

    setSaveSuccess(true);
    fetchReports();

    setTimeout(() => setSaveSuccess(false), 3000);
  } catch (err) {
    console.error("SAVE ERROR:", err.response?.data || err);
  }
};

  const handleDelete = async () => {
    if (!window.confirm("Delete this report? This cannot be undone.")) return;
    try {
      await axios.delete(`${API}/api/reports/${selectedReport.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedReport(null);
      fetchReports();
    } catch (err) { console.error(err); }
  };

  // ── Export CSV ──────────────────────────────────────────────────────────
  const exportCSV = () => {
    const rows = [
      ["ID", "Title", "Category", "Severity", "Status", "Address", "Date", "Confirms", "Upvotes"],
      ...filtered.map((r) => [
        r.id, r.title, r.category, r.severity, r.status || "pending",
        r.address, formatDate(r.date), r.confirms || 0, r.upvotes || 0,
      ]),
    ];
    const csv  = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `reports-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Page numbers ────────────────────────────────────────────────────────
  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (page <= 3)       return [1, 2, 3, "...", totalPages];
    if (page >= totalPages - 2) return [1, "...", totalPages - 2, totalPages - 1, totalPages];
    return [1, "...", page - 1, page, page + 1, "...", totalPages];
  }, [page, totalPages]);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="ar">
      <AdminHeader />

      <div className="ar-body">

        {/* ── Left panel ── */}
        <div className="ar-left">

          <div className="ar-page-header">
            <div className="ar-page-title">
              Reports <span>{filtered.length} total</span>
            </div>
            <button className="ar-export-btn" onClick={exportCSV}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1v8M4 6l3 3 3-3M2 10v2a1 1 0 001 1h8a1 1 0 001-1v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Export CSV
            </button>
          </div>

          {/* Stats */}
          <div className="ar-stats">
            {[
              { key: "all",      label: "All reports",    num: stats.all,      cls: "" },
              { key: "pending",  label: "Pending review", num: stats.pending,  cls: "amber" },
              { key: "flagged",  label: "Flagged",        num: stats.flagged,  cls: "red" },
              { key: "resolved", label: "Resolved",       num: stats.resolved, cls: "green" },
            ].map((s) => (
              <div
                key={s.key}
                className={`ar-stat ${statusFilter === s.key || (s.key === "all" && statusFilter === "all") ? "active" : ""}`}
                onClick={() => { setStatusFilter(s.key === "all" ? "all" : s.key); setPage(1); }}
              >
                <div className={`ar-stat-num ${s.cls}`}>{s.num}</div>
                <div className="ar-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="ar-filters">
            <div className="ar-search-wrap">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4"/>
                <path d="M9 9l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              <input
                className="ar-search"
                placeholder="Search title, location, user..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>

            <div className="ar-filter-row">
              <select className="ar-select" value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
                <option value="all">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select className="ar-select" value={sevFilter} onChange={(e) => { setSevFilter(e.target.value); setPage(1); }}>
                <option value="all">All severity</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="ar-filter-row">
              <select className="ar-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                <option value="all">All statuses</option>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
              <select className="ar-select" value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}>
                <option value="all">Any time</option>
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="month">Last month</option>
              </select>
            </div>

            <div className="ar-filter-bottom">
              <select className="ar-sort" value={`${sortCol}-${sortDir}`} onChange={(e) => {
                const [col, dir] = e.target.value.split("-");
                setSortCol(col); setSortDir(dir); setPage(1);
              }}>
                <option value="created_at-desc">Sort: Newest</option>
                <option value="created_at-asc">Sort: Oldest</option>
                <option value="title-asc">Sort: A–Z</option>
               <option value="verification-desc">Sort: Most trusted</option>
              </select>

              {selected.size > 0 && (
                <div className="ar-bulk-actions">
                  <button className="ar-bulk-btn" onClick={() => bulkUpdateStatus("resolved")}>
                    ✓ Resolve ({selected.size})
                  </button>
                  <button className="ar-bulk-btn" onClick={() => bulkUpdateStatus("flagged")}>
                    Flag ({selected.size})
                  </button>
                  <button className="ar-bulk-btn danger" onClick={bulkDelete}>
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="ar-table-wrap">
            <table className="ar-table">
              <thead>
                <tr>
                  <th className="col-check">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} />
                  </th>
                  <th className="col-id">#</th>
                  <th className={`col-title ${sortCol === "title" ? "sorted" : ""}`} onClick={() => toggleSort("title")}>
                    Report {sortCol === "title" ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
                  </th>
                  <th className="col-cat">Category</th>
                  <th className="col-sev">Severity</th>
                  <th className="col-stat">Status</th>
                  <th className={`col-ver ${sortCol === "confirms" ? "sorted" : ""}`} onClick={() => toggleSort("confirms")}>
                    Verified {sortCol === "confirms" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </th>
                  <th className={`col-date ${sortCol === "created_at" ? "sorted" : ""}`} onClick={() => toggleSort("created_at")}>
                    Date {sortCol === "created_at" ? (sortDir === "asc" ? "↑" : "↓") : "↓"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(6).fill(null).map((_, i) => (
                    <tr key={i}>
                      {Array(8).fill(null).map((_, j) => (
                        <td key={j}>
                          <div style={{ height: 12, borderRadius: 4, background: "#f0ede8", animation: "pulse 1.4s ease-in-out infinite" }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : paginated.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: "center", padding: "32px", color: "#bbb", fontSize: 13 }}>No reports match your filters.</td></tr>
                ) : paginated.map((r) => (
                  <tr
                    key={r.id}
                    className={selectedReport?.id === r.id ? "selected" : ""}
                    onClick={() => setSelectedReport(r)}
                  >
                    <td className="col-check" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleOne(r.id)} />
                    </td>
                    <td className="col-id">{r.id}</td>
                    <td className="col-title">
                      <span className="ar-cell-truncate">{r.title}</span>
                    </td>
                    <td className="col-cat">
                      <span className="ar-cell-truncate" style={{ color: "#666", fontSize: 11 }}>{r.category}</span>
                    </td>
                    <td className="col-sev">
                      <span className={`ar-sev ${(r.severity || "").toLowerCase()}`}>{r.severity || "—"}</span>
                    </td>
                    <td className="col-stat">
                      <span className={`ar-pill ${statusPillClass(r.status)}`}>{statusLabel(r.status)}</span>
                    </td>
                <td className="col-ver">
  {r.confirms > r.rejections ? (
    <span className="ar-verified-positive">✓ {r.confirms}</span>
  ) : r.rejections > r.confirms ? (
    <span className="ar-verified-negative">✕ {r.rejections}</span>
  ) : (
    <span className="ar-verified-neutral">—</span>
  )}
</td>
                    <td className="col-date">{formatDate(r.date || r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="ar-pagination">
            <div className="ar-pagination-info">
              Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} reports
            </div>
            <div className="ar-pages">
              <button className="ar-page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>‹</button>
              {pageNumbers.map((n, i) =>
                n === "..." ? (
                  <span key={`ellipsis-${i}`} className="ar-page-ellipsis">…</span>
                ) : (
                  <button key={n} className={`ar-page-btn ${page === n ? "active" : ""}`} onClick={() => setPage(n)}>{n}</button>
                )
              )}
              <button className="ar-page-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>›</button>
            </div>
          </div>
        </div>

        {/* ── Right panel — detail ── */}
        <div className="ar-right">
          {!selectedReport ? (
            <div className="ar-empty-state">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <rect x="10" y="8" width="28" height="32" rx="4" stroke="currentColor" strokeWidth="2"/>
                <path d="M16 18h16M16 24h16M16 30h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <p>Select a report to review</p>
            </div>
          ) : (
            <div className="ar-detail">
              {selectedReport.image ? (
                <img src={`${API}/uploads/${selectedReport.image}`} alt="report" className="ar-detail-img" />
              ) : (
                <div className="ar-detail-no-img">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                    <circle cx="8.5" cy="10.5" r="1.5" fill="currentColor"/>
                    <path d="M3 16l5-4 4 3.5 3-2.5 6 5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
                  </svg>
                  No photo attached
                </div>
              )}

              <div className="ar-detail-body">
                <div className="ar-detail-header">
                  <div className="ar-detail-title">{selectedReport.title}</div>
                  <span className={`ar-pill ${statusPillClass(selectedReport.status)}`}>
                    {statusLabel(selectedReport.status)}
                  </span>
                </div>

                <div className="ar-detail-meta">
                  <div className="ar-detail-meta-row">
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                      <path d="M7 1.5C4.79 1.5 3 3.29 3 5.5c0 3.25 4 7 4 7s4-3.75 4-7c0-2.21-1.79-3.5-4-3.5z" stroke="#e24b4a" strokeWidth="1.3" fill="#fdecea"/>
                      <circle cx="7" cy="5.5" r="1.3" fill="#e24b4a"/>
                    </svg>
                    {selectedReport.address || "No address"}
                  </div>
                  <div className="ar-detail-meta-row">
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="5" stroke="#aaa" strokeWidth="1.3"/>
                      <path d="M7 4.5V7.2l1.8 1.2" stroke="#aaa" strokeWidth="1.3" strokeLinecap="round"/>
                    </svg>
                    {formatDate(selectedReport.date)} · submitted {timeAgo(selectedReport.created_at || selectedReport.date)}
                  </div>
                  {selectedReport.description && (
                    <div className="ar-detail-desc">{selectedReport.description}</div>
                  )}
                </div>

                <div className="ar-detail-fields">
                  <div className="ar-detail-field">
                    <span className="ar-detail-field-key">Category</span>
                    <span className="ar-detail-field-val">{selectedReport.category}</span>
                  </div>
                  {selectedReport.subcategory && (
                    <div className="ar-detail-field">
                      <span className="ar-detail-field-key">Subcategory</span>
                      <span className="ar-detail-field-val">{selectedReport.subcategory}</span>
                    </div>
                  )}
                  <div className="ar-detail-field">
                    <span className="ar-detail-field-key">Severity</span>
                    <span className="ar-detail-field-val">{selectedReport.severity || "—"}</span>
                  </div>
                  <div className="ar-detail-field">
                    <span className="ar-detail-field-key">Verifications</span>
                    <span className="ar-detail-field-val">✓ {selectedReport.confirms || 0} confirmed</span>
                  </div>
                  <div className="ar-detail-field">
                    <span className="ar-detail-field-key">Upvotes</span>
                    <span className="ar-detail-field-val">↑ {selectedReport.upvotes || 0}</span>
                  </div>
                  <div className="ar-detail-field">
  <span className="ar-detail-field-key">Rejections</span>
  <span className="ar-detail-field-val">
    ✕ {selectedReport.rejections || 0} rejected
  </span>
</div>
                  <div className="ar-detail-field">
                    <span className="ar-detail-field-key">User ID</span>
                    <span className="ar-detail-field-val">#{selectedReport.user_id}</span>
                  </div>
                </div>

                {/* Admin actions */}
                <div className="ar-detail-actions">
                  <div className="ar-action-label">Update status</div>
                  <div className="ar-status-btns">
                    {STATUS_OPTIONS.map((s) => (
                      <button
                        key={s}
                        className={`ar-status-btn ${newStatus === s ? "current" : ""}`}
                        onClick={() => setNewStatus(s)}
                      >
                        {statusLabel(s)}
                      </button>
                    ))}
                  </div>

                  <div className="ar-action-label" style={{ marginTop: 8 }}>Admin note</div>
                  <textarea
                    className="ar-note-input"
                    placeholder="Add a note visible to the user (e.g. 'Reported to Cardiff Council waste team. Awaiting response.')..."
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                  />

                  {saveSuccess && <div className="ar-save-success">✓ Changes saved</div>}

                  <div className="ar-action-row">
                    <button className="ar-save-btn" onClick={handleSave}>Save changes</button>
                    <button className="ar-flag-btn" onClick={() => { setNewStatus("flagged"); handleSave(); }}>Flag</button>
                    <button className="ar-delete-btn" onClick={handleDelete}>Delete</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}