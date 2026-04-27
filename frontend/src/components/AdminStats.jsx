import "../styles/admin-dashboard.css";

function AdminStats({ reports = [], users = [] }) {
  const today = new Date().toISOString().split("T")[0];

  // 📊 Calculations
  const totalReports = reports.length;

  const pendingReports = reports.filter(
    (r) => r.status === "Pending"
  ).length;

  const todayReports = reports.filter(
    (r) => r.date && r.date.startsWith(today)
  ).length;

  const flaggedReports = reports.filter(
    (r) => r.status === "Flagged"
  ).length;

  const totalUsers = users.length;

  return (
    <div className="admin-stats">

      <h1>Dashboard</h1>
      <p className="subtitle">
        Overview for today, {new Date().toLocaleDateString("en-GB")}
      </p>

      <div className="stats-grid">

        {/* Total Reports */}
        <div className="stat-card">
          <h4>Total reports</h4>
          <h2>{totalReports}</h2>
          <span className="stat-sub red">+{todayReports} today</span>
        </div>

        {/* Pending */}
        <div className="stat-card">
          <h4>Pending review</h4>
          <h2>{pendingReports}</h2>
          <span className="stat-sub red">needs attention</span>
        </div>

        {/* Users */}
        <div className="stat-card">
          <h4>Registered users</h4>
          <h2>{totalUsers}</h2>
          <span className="stat-sub grey">+4 this week</span>
        </div>

        {/* Flagged */}
        <div className="stat-card">
          <h4>Flagged / spam</h4>
          <h2>{flaggedReports}</h2>
          <span className="stat-sub red">review needed</span>
        </div>

      </div>
    </div>
  );
}

export default AdminStats;