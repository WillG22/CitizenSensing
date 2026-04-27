

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
 

 
const categoryIcons = {
  "Traffic & Transport":      new L.Icon({ iconUrl: "/icons/warning.png", iconSize: [32, 32] }),
  "Public Health":        new L.Icon({ iconUrl: "/icons/public-health.png", iconSize: [32, 32] }),
  "Environment":   new L.Icon({ iconUrl: "/icons/planet-earth.png", iconSize: [32, 32] }),
  "Safety & Security":   new L.Icon({ iconUrl: "/icons/worker.png", iconSize: [32, 32] }),
  "Waste & Cleanliness":   new L.Icon({ iconUrl: "/icons/garbage.png", iconSize: [32, 32] }),
  "Infrastructure Issues":   new L.Icon({ iconUrl: "/icons/infrastructure.png", iconSize: [32, 32] }),
  "Utilities & Services":   new L.Icon({ iconUrl: "/icons/utilities.png", iconSize: [32, 32] }),
  "Weather & Natural Events":   new L.Icon({ iconUrl: "/icons/meteorology.png", iconSize: [32, 32] }),
  "Community & Social Issues":   new L.Icon({ iconUrl: "/icons/social-issues.png", iconSize: [32, 32] }),
};
 
const defaultIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  iconSize: [25, 41],
});
 
const getIcon = (category) => categoryIcons[category] || defaultIcon;
 
function LocateUser({ onLocate }) {
  const map = useMap();
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        map.setView(coords, 15);
        onLocate?.(coords);
      },
      (err) => console.error("Location error:", err)
    );
  }, [map, onLocate]);
  return null;
}
 
function RecenterMap({ position }) {
  const map = useMap();
  if (position) map.setView([position.lat, position.lng], 14);
  return null;
}
 
function FlyToReport({ report }) {
  const map = useMap();
  if (report) map.flyTo([report.latitude, report.longitude], 15);
  return null;
}

export default function ReportsMap({
  reports = [],
  selectedReport = null,
  onSelectReport,
  searchPosition = null,
  userPosition = null,
  onLocate,
  center = [51.4816, -3.1791],
  zoom = 13,
  style,
  className,
  showUserMarker = true,
}) {
  const validReports = reports.filter((r) => r.latitude && r.longitude);
 
  return (
    <div className={className} style={style}>
      <MapContainer center={center} zoom={zoom}>
        <LocateUser onLocate={onLocate} />
 
        {searchPosition && <RecenterMap position={searchPosition} />}
        {selectedReport && <FlyToReport report={selectedReport} />}
 
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
 
        {showUserMarker && userPosition && (
          <Marker position={userPosition}>
            <Popup>You are here</Popup>
          </Marker>
        )}
 
        {searchPosition && (
          <Marker position={[searchPosition.lat, searchPosition.lng]}>
            <Popup>Search location</Popup>
          </Marker>
        )}
 
        <MarkerClusterGroup>
          {validReports.map((report) => (
            <Marker
              key={report.id}
              position={[report.latitude, report.longitude]}
              icon={getIcon(report.category)}
              eventHandlers={{ click: () => onSelectReport?.(report) }}
            >
    
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}