import "../styles/admin-details.css";
import axios from "axios";
import { useState } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import L from "leaflet";
delete L.Icon.Default.prototype._getIconUrl;


function AdminDashboardDetails({ reports, fetchReports }) {

  const recentReports = reports.slice(0, 5);
const [selectedReport, setSelectedReport] = useState(null);

  const categoryCounts = reports.reduce((acc, report) => {
    acc[report.category] = (acc[report.category] || 0) + 1;
    return acc;
  }, {});

  const maxCount = Math.max(...Object.values(categoryCounts), 1);

const handleUpdate = async (id, status) => {
  try {
    const token = localStorage.getItem("token");

    await axios.put(
      `http://localhost:5001/api/reports/${id}/status`,
      { status },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    setSelectedReport(null);
    fetchReports();

  } catch (err) {
    console.error(err);
  }
};

  return (
   
    <div className="dashboard-details">

      {/* LEFT: RECENT REPORTS */}
      <div className="recent-reports">

        <h3>Recent reports</h3>

        <div className="table-header">
          <span>Report</span>
          <span>Category</span>
          <span>User</span>
          <span>Status</span>
          <span></span>
        </div>

        {recentReports.map((r) => (
          <div key={r.id} className="table-row">

            <span className="title">{r.title}</span>
            <span>{r.category}</span>
            <span>{r.username || "user"}</span>

            <span className={`status ${r.status.toLowerCase()}`}>
              {r.status}
            </span>
<button
  className="action-btn"
  onClick={() => setSelectedReport(r)}
>
  Review
</button>
 {selectedReport && (
  <div className="review-overlay">

    <div className="review-panel">

      {/* Close */}
      <button
        className="close-btn"
        onClick={() => setSelectedReport(null)}
      >
        ✕
      </button>

      {/* Image */}
      {selectedReport.image && (
        <img
          src={`http://localhost:5001/uploads/${selectedReport.image}`}
          alt="report"
          className="review-image"
        />
      )}

      {/* Content */}
      <h2>{selectedReport.title}</h2>

      <p><strong>Category:</strong> {selectedReport.category}</p>

      <p><strong>Description:</strong></p>
      <p>{selectedReport.description}</p>

      <p><strong>Address:</strong> {selectedReport.address}</p>
{selectedReport.latitude && selectedReport.longitude && (
  <div className="review-map">

    <MapContainer
      center={[
        selectedReport.latitude,
        selectedReport.longitude
      ]}
      zoom={15}
      scrollWheelZoom={false}
      dragging={false}
      doubleClickZoom={false}
      zoomControl={false}
      style={{ height: "200px", width: "100%" }}
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <Marker
        position={[
          selectedReport.latitude,
          selectedReport.longitude
        ]}
      />

    </MapContainer>

  </div>
)}
      <p><strong>Date:</strong> {selectedReport.date} {selectedReport.time}</p>

      <p><strong>Status:</strong> {selectedReport.status}</p>

      {/* ACTIONS */}
      <div className="review-actions">

        <button
          className="approve-btn"
          onClick={() => handleUpdate(selectedReport.id, "Approved")}
        >
          Approve
        </button>

        <button
          className="reject-btn"
          onClick={() => handleUpdate(selectedReport.id, "Rejected")}
        >
          Reject
        </button>

      </div>

    </div>

  </div>
)}
          </div>
        ))}

      </div>

      {/* RIGHT: CATEGORY STATS */}
      <div className="category-stats">

        <h3>Reports by category</h3>

        {Object.entries(categoryCounts).map(([category, count]) => (
          <div key={category} className="category-row">

            <span>{category}</span>

            <div className="bar">
              <div
                className="fill"
                style={{
                  width: `${(count / maxCount) * 100}%`
                }}
              />
            </div>

            <span className="count">{count}</span>

          </div>
        ))}

      </div>

    </div>
  );
}

export default AdminDashboardDetails;