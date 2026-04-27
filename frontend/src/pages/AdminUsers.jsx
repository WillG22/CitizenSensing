import { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";


// ── Replace with your actual admin Header component ──────────────────────────
import AdminHeader from "../components/AdminHeader";

const API       = "http://localhost:5001";
const PAGE_SIZE = 8;

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatDate(str) {
  if (!str) return "—";
  return new Date(str).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" });
}

function timeAgo(str) {
  if (!str) return "—";
  const diff = Math.floor((Date.now() - new Date(str)) / 1000);
  if (diff < 60)    return "just now";
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// Generate initials and a stable background colour from a name
function avatarProps(name = "") {
  const parts    = name.trim().split(/\s+/);
  const initials = parts.length >= 2
    ? parts[0][0] + parts[1][0]
    : (parts[0]?.[0] || "?").toUpperCase();
  const COLOURS = [
    { bg: "#e6f1fb", color: "#185fa5" },
    { bg: "#eaf3de", color: "#2e6b0a" },
    { bg: "#faeeda", color: "#854f0b" },
    { bg: "#fdecea", color: "#c0392b" },
    { bg: "#f0edf9", color: "#534ab7" },
    { bg: "#e1f5ee", color: "#0f6e56" },
  ];
  let hash = 0;
  for (const c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash);
  return { initials: initials.toUpperCase(), ...COLOURS[Math.abs(hash) % COLOURS.length] };
}

function riskLevel(rejectedCount = 0) {
  return rejectedCount > 3 ? "high" : "low";
}
function userStatusClass(status) {
  if (!status) return "new";
  return status.toLowerCase();
}

function userStatusLabel(status) {
  if (!status) return "New";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

const ROLE_OPTIONS    = ["user", "mod", "admin"];
const STATUS_OPTIONS  = ["active", "new", "flagged", "banned"];

// ── Component ─────────────────────────────────────────────────────────────────
export default function AdminUsers() {
  const token = localStorage.getItem("token");

  const [users,          setUsers]          = useState([]);
  const [userReports,    setUserReports]    = useState({});   // { [userId]: report[] }
  const [loading,        setLoading]        = useState(true);

  // Filters
  const [search,         setSearch]         = useState("");
  const [roleFilter,     setRoleFilter]     = useState("all");
  const [statusFilter,   setStatusFilter]   = useState("all");
  const [activityFilter, setActivityFilter] = useState("all");
  const [sortCol,        setSortCol]        = useState("created_at");
  const [sortDir,        setSortDir]        = useState("desc");

  // Selection
  const [selected,       setSelected]       = useState(new Set());
  const [selectedUser,   setSelectedUser]   = useState(null);

  // Pagination
  const [page,           setPage]           = useState(1);

  // Detail panel edits
  const [newRole,        setNewRole]        = useState("");
  const [newStatus,      setNewStatus]      = useState("");
  const [adminNote,      setAdminNote]      = useState("");
  const [saveSuccess,    setSaveSuccess]    = useState(false);

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      // ── Replace with your actual users endpoint ──
      const res = await axios.get(`${API}/api/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchUserReports = useCallback(async (userId) => {
    if (userReports[userId]) return; // already fetched
    try {
      const res = await axios.get(`${API}/api/reports/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUserReports((prev) => ({ ...prev, [userId]: res.data }));
    } catch (err) {
      console.error(err);
    }
  }, [token, userReports]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // Pre-fill detail panel when user is selected
  useEffect(() => {
    if (selectedUser) {
      setNewRole(selectedUser.role || "user");
      setNewStatus(selectedUser.status || "new");
      setAdminNote(selectedUser.admin_note || "");
      setSaveSuccess(false);
      fetchUserReports(selectedUser.id);
    }
  }, [selectedUser, fetchUserReports]);

  // ── Filtering + sorting ──────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let result = users.filter((u) => {
      const q = search.toLowerCase();
      if (q && !(
        u.name?.toLowerCase().includes(q)     ||
        u.email?.toLowerCase().includes(q)    ||
        u.postcode?.toLowerCase().includes(q)
      )) return false;

      if (roleFilter   !== "all" && u.role   !== roleFilter)           return false;
      if (statusFilter !== "all" && (u.status || "new") !== statusFilter) return false;

      if (activityFilter !== "all") {
        const count = u.report_count || 0;
        if (activityFilter === "active"   && count === 0) return false;
        if (activityFilter === "inactive" && count > 0)   return false;
        if (activityFilter === "high"     && count < 10)  return false;
      }

      return true;
    });

    result.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortCol === "created_at")   return dir * (new Date(a.created_at) - new Date(b.created_at));
      if (sortCol === "name")         return dir * (a.name || "").localeCompare(b.name || "");
      if (sortCol === "report_count") return dir * ((a.report_count || 0) - (b.report_count || 0));
      return 0;
    });

    return result;
  }, [users, search, roleFilter, statusFilter, activityFilter, sortCol, sortDir]);

  // ── Stats ────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return {
      all:     users.length,
      active:  users.filter((u) => new Date(u.last_active || u.created_at) > thirtyDaysAgo).length,
      flagged: users.filter((u) => u.status === "flagged").length,
      banned:  users.filter((u) => u.status === "banned").length,
    };
  }, [users]);

  // ── Pagination ────────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const allChecked = paginated.length > 0 && paginated.every((u) => selected.has(u.id));

  const toggleSort = (col) => {
    if (sortCol === col) setSortDir((d) => d === "asc" ? "desc" : "asc");
    else { setSortCol(col); setSortDir("desc"); }
    setPage(1);
  };

  const toggleAll = () => {
    if (allChecked) {
      setSelected((prev) => { const n = new Set(prev); paginated.forEach((u) => n.delete(u.id)); return n; });
    } else {
      setSelected((prev) => { const n = new Set(prev); paginated.forEach((u) => n.add(u.id)); return n; });
    }
  };

  const toggleOne = (id) => {
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  // ── Bulk actions ──────────────────────────────────────────────────────────
  const bulkUpdateStatus = async (status) => {
    try {
      await Promise.all([...selected].map((id) =>
        axios.patch(`${API}/api/users/${id}`, { status }, {
          headers: { Authorization: `Bearer ${token}` },
        })
      ));
      setSelected(new Set());
      fetchUsers();
    } catch (err) { console.error(err); }
  };

  const bulkDelete = async () => {
    if (!window.confirm(`Delete ${selected.size} user(s)? This cannot be undone.`)) return;
    try {
      await Promise.all([...selected].map((id) =>
        axios.delete(`${API}/api/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      ));
      setSelected(new Set());
      setSelectedUser(null);
      fetchUsers();
    } catch (err) { console.error(err); }
  };

  // ── Save user changes ─────────────────────────────────────────────────────
  const handleSave = async () => {
    try {
      await axios.patch(
        `${API}/api/users/${selectedUser.id}`,
        { role: newRole, status: newStatus, admin_note: adminNote },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSaveSuccess(true);
      fetchUsers();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) { console.error(err); }
  };

  const handleBan = async () => {
    const isBanned = newStatus === "banned";
    if (!isBanned && !window.confirm(`Ban ${selectedUser.name}? They will lose access.`)) return;
    const status = isBanned ? "active" : "banned";
    setNewStatus(status);
    try {
      await axios.patch(
        `${API}/api/users/${selectedUser.id}`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchUsers();
    } catch (err) { console.error(err); }
  };

  // ── Export CSV ────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const rows = [
      ["ID", "Name", "Email", "Role", "Status", "Reports", "Postcode", "Joined"],
      ...filtered.map((u) => [
        u.id, u.name, u.email, u.role || "user", u.status || "new",
        u.report_count || 0, u.postcode || "", formatDate(u.created_at),
      ]),
    ];
    const csv  = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Page numbers ──────────────────────────────────────────────────────────
  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (page <= 3)       return [1, 2, 3, "...", totalPages];
    if (page >= totalPages - 2) return [1, "...", totalPages - 2, totalPages - 1, totalPages];
    return [1, "...", page - 1, page, page + 1, "...", totalPages];
  }, [page, totalPages]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="au">
      <AdminHeader />

      <div className="au-body">

        {/* ── Left panel ── */}
        <div className="au-left">

          <div className="au-page-header">
            <div className="au-page-title">
              Users <span>{filtered.length} total</span>
            </div>
            <button className="au-export-btn" onClick={exportCSV}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 1v8M4 6l3 3 3-3M2 10v2a1 1 0 001 1h8a1 1 0 001-1v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Export CSV
            </button>
          </div>

          {/* Stats */}
          <div className="au-stats">
            {[
              { key: "all",     label: "All users",        num: stats.all,     cls: ""       },
              { key: "active",  label: "Active (30 days)", num: stats.active,  cls: "green"  },
              { key: "flagged", label: "Flagged accounts", num: stats.flagged, cls: "amber"  },
              { key: "banned",  label: "Banned",           num: stats.banned,  cls: "red"    },
            ].map((s) => (
              <div
                key={s.key}
                className={`au-stat ${statusFilter === s.key || (s.key === "all" && statusFilter === "all") ? "active" : ""}`}
                onClick={() => { setStatusFilter(s.key === "all" ? "all" : s.key); setPage(1); }}
              >
                <div className={`au-stat-num ${s.cls}`}>{s.num.toLocaleString()}</div>
                <div className="au-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="au-filters">
            <div className="au-search-wrap">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4"/>
                <path d="M9 9l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              <input
                className="au-search"
                placeholder="Search by name, email or postcode..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>

            <select className="au-select" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
              <option value="all">All roles</option>
              {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
            </select>

            <select className="au-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="all">All statuses</option>
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>

            <select className="au-select" value={activityFilter} onChange={(e) => { setActivityFilter(e.target.value); setPage(1); }}>
              <option value="all">Any activity</option>
              <option value="active">Has submitted reports</option>
              <option value="inactive">No reports yet</option>
              <option value="high">High activity (10+ reports)</option>
            </select>

            <div className="au-filter-bottom">
              <select className="au-sort" value={`${sortCol}-${sortDir}`} onChange={(e) => {
                const [col, dir] = e.target.value.split("-");
                setSortCol(col); setSortDir(dir); setPage(1);
              }}>
                <option value="created_at-desc">Sort: Newest</option>
                <option value="created_at-asc">Sort: Oldest</option>
                <option value="name-asc">Sort: A–Z</option>
                <option value="report_count-desc">Sort: Most reports</option>
              </select>

              {selected.size > 0 && (
                <div className="au-bulk-actions">
                  <button className="au-bulk-btn" onClick={() => bulkUpdateStatus("flagged")}>
                    Flag ({selected.size})
                  </button>
                  <button className="au-bulk-btn" onClick={() => bulkUpdateStatus("banned")}>
                    Ban ({selected.size})
                  </button>
                  <button className="au-bulk-btn danger" onClick={bulkDelete}>
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="au-table-wrap">
            <table className="au-table">
              <thead>
                <tr>
                  <th style={{ width: 36 }}>
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} />
                  </th>
                  <th style={{ width: 36 }}></th>
                  <th className={sortCol === "name" ? "sorted" : ""} onClick={() => toggleSort("name")} style={{ width: 90 }}>
                    User {sortCol === "name" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </th>
                  <th style={{ width: 90 }}>Email</th>
                  <th style={{ width: 50 }}>Role</th>
                  <th className={sortCol === "report_count" ? "sorted" : ""} onClick={() => toggleSort("report_count")} style={{ width: 60 }}>
                    Reports {sortCol === "report_count" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </th>
                  <th style={{ width: 50 }}>Risk</th>
                  <th style={{ width: 65 }}>Status</th>
                  <th className={sortCol === "created_at" ? "sorted" : ""} onClick={() => toggleSort("created_at")} style={{ width: 60 }}>
                    Joined {sortCol === "created_at" ? (sortDir === "asc" ? "↑" : "↓") : "↓"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array(8).fill(null).map((_, i) => (
                    <tr key={i}>
                      {Array(9).fill(null).map((_, j) => (
                        <td key={j}>
                          <div style={{ height: 12, borderRadius: 4, background: "#f0ede8", animation: "pulse 1.4s ease-in-out infinite" }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : paginated.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: "center", padding: "32px", color: "#bbb", fontSize: 13 }}>No users match your filters.</td></tr>
                ) : paginated.map((u) => {
                  const av   = avatarProps(u.name || u.email || "?");
       const risk = riskLevel(u.rejected_reports_count);
                  return (
                    <tr
                      key={u.id}
                      className={selectedUser?.id === u.id ? "selected" : ""}
                      onClick={() => setSelectedUser(u)}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggleOne(u.id)} />
                      </td>
                      <td>
                        <div className="au-avatar" style={{ background: av.bg, color: av.color }}>{av.initials}</div>
                      </td>
                      <td>
                        <span className="au-cell-trunc" style={{ maxWidth: 80, fontWeight: 500 }}>{u.name || "—"}</span>
                      </td>
                      <td>
                        <span className="au-cell-trunc">{u.email}</span>
                      </td>
                      <td>
                        <span className={`au-role ${(u.role || "user").toLowerCase()}`}>{u.role || "User"}</span>
                      </td>
                      <td style={{ color: "#555" }}>{u.report_count || 0}</td>
                     <td>
  <span className={`au-risk-dot ${risk}`} >
  

 </span>
</td>
                      <td>
                        <span className={`au-status ${userStatusClass(u.status)}`}>{userStatusLabel(u.status)}</span>
                      </td>
                      <td style={{ color: "#aaa", fontSize: 11 }}>{formatDate(u.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="au-pagination">
            <div className="au-pagination-info">
              Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} users
            </div>
            <div className="au-pages">
              <button className="au-page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>‹</button>
              {pageNumbers.map((n, i) =>
                n === "..." ? (
                  <span key={`e${i}`} className="au-page-ellipsis">…</span>
                ) : (
                  <button key={n} className={`au-page-btn ${page === n ? "active" : ""}`} onClick={() => setPage(n)}>{n}</button>
                )
              )}
              <button className="au-page-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>›</button>
            </div>
          </div>
        </div>

        {/* ── Right panel — user detail ── */}
        <div className="au-right">
          {!selectedUser ? (
            <div className="au-empty-state">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="18" r="8" stroke="currentColor" strokeWidth="2"/>
                <path d="M8 42c0-8.837 7.163-16 16-16s16 7.163 16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <p>Select a user to view profile</p>
            </div>
          ) : (() => {
            const av      = avatarProps(selectedUser.name || selectedUser.email || "?");
            const reports = userReports[selectedUser.id] || [];
            const isBanned = newStatus === "banned";

            return (
              <div className="au-detail">

                {/* Profile card */}
                <div className="au-detail-card">
                  <div className="au-profile-header">
                    <div className="au-profile-avatar" style={{ background: av.bg, color: av.color }}>
                      {av.initials}
                    </div>
                    <div>
                      <div className="au-profile-name">{selectedUser.name || "No name"}</div>
                      <div className="au-profile-email">{selectedUser.email}</div>
                      <div className="au-profile-badges">
                        <span className={`au-role ${(selectedUser.role || "user").toLowerCase()}`}>{selectedUser.role || "User"}</span>
                        <span className={`au-status ${userStatusClass(selectedUser.status)}`}>{userStatusLabel(selectedUser.status)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="au-detail-fields">
                    <div className="au-detail-field">
                      <span className="au-detail-key">User ID</span>
                      <span className="au-detail-val">#{selectedUser.id}</span>
                    </div>
                    <div className="au-detail-field">
                      <span className="au-detail-key">Postcode</span>
                      <span className="au-detail-val">{selectedUser.postcode || "—"}</span>
                    </div>
                    <div className="au-detail-field">
                      <span className="au-detail-key">Joined</span>
                      <span className="au-detail-val">{formatDate(selectedUser.created_at)}</span>
                    </div>
                    <div className="au-detail-field">
                      <span className="au-detail-key">Last active</span>
                      <span className="au-detail-val">{timeAgo(selectedUser.last_active || selectedUser.created_at)}</span>
                    </div>
                    <div className="au-detail-field">
                      <span className="au-detail-key">Reports submitted</span>
                      <span className="au-detail-val">{selectedUser.report_count || reports.length || 0}</span>
                    </div>
                    <div className="au-detail-field">
                      <span className="au-detail-key">Verifications given</span>
                      <span className="au-detail-val">{selectedUser.confirmations_given || "—"}</span>
                    </div>
                    
                    {selectedUser.admin_note && (
                      <div className="au-detail-field">
                        <span className="au-detail-key">Admin note</span>
                        <span className="au-detail-val" style={{ color: "#854f0b", maxWidth: 220, textAlign: "right" }}>
                          {selectedUser.admin_note}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent reports */}
                {reports.length > 0 && (
                  <div className="au-detail-card">
                    <div className="au-recent-title">Recent reports</div>
                    {reports.slice(0, 5).map((r) => (
                      <div key={r.id} className="au-recent-item">
                        <span className="au-recent-item-title">{r.title}</span>
                        <span className="au-recent-item-date">{formatDate(r.date)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Admin actions */}
                <div className="au-detail-card">
                  <div className="au-actions-label">Change role</div>
                  <div className="au-role-btns">
                    {ROLE_OPTIONS.map((r) => (
                      <button
                        key={r}
                        className={`au-role-btn ${newRole === r ? "current" : ""}`}
                        onClick={() => setNewRole(r)}
                      >
                        {r.charAt(0).toUpperCase() + r.slice(1)}
                      </button>
                    ))}
                  </div>

                  <div className="au-actions-label">Account status</div>
                  <div className="au-status-btns">
                    {STATUS_OPTIONS.map((s) => (
                      <button
                        key={s}
                        className={`au-status-btn ${newStatus === s ? "current" : ""}`}
                        onClick={() => setNewStatus(s)}
                      >
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </button>
                    ))}
                  </div>

                  <div className="au-actions-label">Admin note</div>
                  <textarea
                    className="au-note-input"
                    placeholder="Internal note about this user (not visible to them)..."
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                  />

                  {saveSuccess && <div className="au-save-success">✓ Changes saved</div>}

                  <div className="au-action-row">
                    <button className="au-save-btn" onClick={handleSave}>Save changes</button>
                    <button
                      className="au-ban-btn"
                      onClick={handleBan}
                      style={isBanned ? { background: "#eaf3de", borderColor: "#c0dd97", color: "#2e6b0a" } : {}}
                    >
                      {isBanned ? "Unban" : "Ban user"}
                    </button>
                  </div>
                </div>

              </div>
            );
          })()}
        </div>

      </div>
    </div>
  );
}