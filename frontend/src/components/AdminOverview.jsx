import "../styles/admin-overview.css";


function AdminOverview(setStatusFilter) {
     const userRaw = localStorage.getItem("user");
  const user = userRaw ? JSON.parse(userRaw) : null;
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });



  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  };
  

  return (
    <div className="admin-overview">

      {/* Greeting */}
      <h1>{greeting()}{user?.name ? `, ${user.name}` : ""}</h1>
      <p className="subtitle">
        {today} — here’s what needs your attention today.
      </p>

      {/* Quick Actions */}
      <h3 className="section-title">Quick Actions</h3>

      <div className="card-grid">

        {/* Review Reports */}
     <div
  className="card clickable"
  onClick={() => setStatusFilter("Pending")}
>
          <div className="icon warning">⚠️</div>
          <h4>Review reports</h4>
          <p>Reports waiting for moderation or approval</p>
          <span className="badge yellow">12 pending</span>
        </div>

        {/* Flagged */}
        <div className="card">
          <div className="icon flag">🚩</div>
          <h4>Flagged content</h4>
          <p>Reports marked as spam or inappropriate</p>
          <span className="badge red">7 flagged</span>
        </div>

        {/* Users */}
        <div className="card">
          <div className="icon user">👤</div>
          <h4>Manage users</h4>
          <p>View, ban, or change roles</p>
          <span className="badge blue">3 new today</span>
        </div>

        {/* Dashboard */}
        <div className="card">
          <div className="icon chart">📈</div>
          <h4>View dashboard</h4>
          <p>Full stats, charts, and breakdowns</p>
        </div>

      </div>
    </div>
  );
}

export default AdminOverview;