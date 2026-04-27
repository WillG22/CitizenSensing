// import { useState } from "react";
// import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
// import L from "leaflet";


// // Fix marker icon issue
// delete L.Icon.Default.prototype._getIconUrl;
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl:
//     "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
//   iconUrl:
//     "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
//   shadowUrl:
//     "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
// });

// function LocationMarker({ updateFormData, setAddress }) {
//   useMapEvents({
//     async click(e) {
//       const lat = e.latlng.lat;
//       const lon = e.latlng.lng;

//       try {
//         const res = await fetch(
//           `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
//         );

//         const data = await res.json();

//         const address = data.display_name || "Unknown location";

//         updateFormData({
//           latitude: lat,
//           longitude: lon,
//           address: address,
//         });
//         setAddress(address);

//       } catch (err) {
//         console.error("Reverse geocoding failed:", err);

//         updateFormData({
//           latitude: lat,
//           longitude: lon,
//           address: "Unknown location",
//         });
//       }
//     },
//   });

//   return null;
// }

// function RecenterMap({ position }) {
//   const map = useMap();

//   if (position) {
//     map.setView([position.lat, position.lng], 15);
//   }

//   return null;
// }

// function StepTwo({ formData, updateFormData, nextStep, prevStep }) {

//   const [address, setAddress] = useState("");
//   const [suggestions, setSuggestions] = useState([]);
  
//   const position =
//     formData.latitude && formData.longitude
//       ? { lat: formData.latitude, lng: formData.longitude }
//       : null;

// const handleAddressChange = async (value) => {
//   setAddress(value);

//   if (value.length < 3) {
//     setSuggestions([]);
//     return;
//   }

//   try {
//     const res = await fetch(
//       `https://nominatim.openstreetmap.org/search?format=json&q=${value}&addressdetails=1&limit=5`
//     );

//     const data = await res.json();
//     setSuggestions(data);

//   } catch (err) {
//     console.error(err);
//   }
// };

// const handleSelectAddress = (place) => {
//   const lat = parseFloat(place.lat);
//   const lon = parseFloat(place.lon);

//   updateFormData({
//     latitude: lat,
//     longitude: lon,
//     address: place.display_name
//   });

//   setAddress(place.display_name);
//   setSuggestions([]);
// };

// const handleUseCurrentLocation = () => {
//   if (!navigator.geolocation) {
//     alert("Geolocation not supported");
//     return;
//   }

//   navigator.geolocation.getCurrentPosition(
//     async (pos) => {
//       const lat = pos.coords.latitude;
//       const lon = pos.coords.longitude;

//       updateFormData({
//         latitude: lat,
//         longitude: lon,
//       });

//       try {
//         const res = await fetch(
//           `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
//         );

//         const data = await res.json();

//         if (data.display_name) {
//           updateFormData({ address: data.display_name });
//           setAddress(data.display_name);
//         }

//       } catch (err) {
//         console.error(err);
//       }
//     },
//     () => {
//       alert("Unable to retrieve location");
//     }
//   );
// };

//   return (
//     <div className="form-wrapper">

//       {/* Steps */}
//       <div className="steps">
//         <span className="step completed"></span>
//         <span className="step active"></span>
//         <span className="step"></span>
//       </div>

//       <h2>Report Your Problem</h2>

//       {/* Date & Time */}
//       <div className="row">
//         <label>Date and time:</label>

//         <div className="date-time-group">
//           <input
//             type="date"
//             value={formData.date}
//             onChange={(e) =>
//               updateFormData({ date: e.target.value })
//             }
//           />

//           <input
//             type="time"
//             value={formData.time}
//             onChange={(e) =>
//               updateFormData({ time: e.target.value })
//             }
//           />
//         </div>
//       </div>

//       {/* Location */}
//       <div className="row">
//         <label>Location:</label>

//        <div className="location-input">

//   <input
//     type="text"
//     placeholder="Type address"
//     value={address}
//     onChange={(e) => handleAddressChange(e.target.value)}
//   />

//   {suggestions.length > 0 && (
//     <div className="suggestions">

//       {suggestions.map((place) => (
//         <div
//           key={place.place_id}
//           className="suggestion-item"
//           onClick={() => handleSelectAddress(place)}
//         >
//           {place.display_name}
//         </div>
//       ))}

//     </div>
//   )}

// </div>
//       </div>

//       {/* Map */}
//       <div className="map-box">
//         <MapContainer
//           center={[51.505, -0.09]}
//           zoom={13}
//           style={{ height: "100%", width: "100%" }}
//         >
//           <TileLayer
//             attribution="&copy; OpenStreetMap contributors"
//             url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//           />

//           <LocationMarker updateFormData={updateFormData} setAddress={setAddress} />

//           <RecenterMap position={position} />

//           {position && <Marker position={position} />}
//         </MapContainer>
//       </div>

//       <button
//         className="secondary-btn"
//         onClick={handleUseCurrentLocation}
//       >
//         Use current location
//       </button>

//       {/* Coordinates preview */}
//       {position && (
//         <p style={{ marginTop: "15px" }}>
//           Selected Location: {position.lat.toFixed(5)},{" "}
//           {position.lng.toFixed(5)}
//         </p>
//       )}


//       {/* Buttons */}
//       <div className="button-row">

//         <button className="secondary-btn" onClick={prevStep}>
//           Back
//         </button>

//         <button className="continue-btn" onClick={nextStep}>
//           Continue
//         </button>

//       </div>
//     </div>
//   );
// }

// export default StepTwo;

import { useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";


delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

function LocationMarker({ updateFormData, setAddress }) {
  useMapEvents({
    async click(e) {
      const { lat, lng } = e.latlng;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        );
        const data = await res.json();
        const address = data.display_name || "Unknown location";
        updateFormData({ latitude: lat, longitude: lng, address });
        setAddress(address);
      } catch {
        updateFormData({ latitude: lat, longitude: lng, address: "Unknown location" });
      }
    },
  });
  return null;
}

function RecenterMap({ position }) {
  const map = useMap();
  if (position) map.setView([position.lat, position.lng], 15);
  return null;
}

const today = new Date().toISOString().split("T")[0];
const nowTime = new Date().toTimeString().slice(0, 5);

const steps = [
  { label: "Problem details", n: 1 },
  { label: "Location & time", n: 2 },
  { label: "Photo & confirm", n: 3 },
];

export default function StepTwo({ formData, updateFormData, nextStep, prevStep }) {
  const [address, setAddress] = useState(formData.address || "");
  const [suggestions, setSuggestions] = useState([]);

  const position =
    formData.latitude && formData.longitude
      ? { lat: formData.latitude, lng: formData.longitude }
      : null;

  const handleAddressChange = async (value) => {
    setAddress(value);
    if (value.length < 3) { setSuggestions([]); return; }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${value}&addressdetails=1&limit=5`
      );
      setSuggestions(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleSelectAddress = (place) => {
    const lat = parseFloat(place.lat);
    const lon = parseFloat(place.lon);
    updateFormData({ latitude: lat, longitude: lon, address: place.display_name });
    setAddress(place.display_name);
    setSuggestions([]);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) { alert("Geolocation not supported"); return; }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        updateFormData({ latitude: lat, longitude: lon });
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
          );
          const data = await res.json();
          if (data.display_name) {
            updateFormData({ address: data.display_name });
            setAddress(data.display_name);
          }
        } catch (err) { console.error(err); }
      },
      () => alert("Unable to retrieve location")
    );
  };

  return (
    <div className="st2-wrap">

      <div className="st2-stepper">
        {steps.map((s, i) => {
          const state = s.n < 2 ? "done" : s.n === 2 ? "active" : "idle";
          return (
            <div key={s.n} className="st2-step">
              <div className={`st2-circle ${state}`}>
                {state === "done" ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2 7l3.5 3.5L12 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : s.n}
              </div>
              <div className="st2-step-label">
                {state === "done" && <div className="top">Step {s.n}</div>}
                <div className={`name ${state === "idle" ? "idle" : ""}`}>{s.label}</div>
              </div>
              {i < steps.length - 1 && <div className="st2-connector" />}
            </div>
          );
        })}
      </div>

      <div className="st2-body">
        <h2 className="st2-heading">Where and when?</h2>
        <p className="st2-sub">Step 2 of 3 — pin the location and set the time</p>

        <div className="st2-label">Location</div>
        <div className="st2-location-row">
          <div className="st2-addr-wrap">
            <input
              type="text"
              placeholder="Type address or postcode"
              value={address}
              onChange={(e) => handleAddressChange(e.target.value)}
            />
       
            {suggestions.length > 0 && (
              <div className="st2-suggestions">
                {suggestions.map((place) => (
                  <div
                    key={place.place_id}
                    className="st2-suggestion"
                    onClick={() => handleSelectAddress(place)}
                  >
                    {place.display_name}
                  </div>
                ))}
              </div>
            )}
          </div>
          <button className="st2-loc-btn" onClick={handleUseCurrentLocation}>
            Use my location
          </button>
        </div>

        <div className="st2-map-box">
          <MapContainer
            center={[51.4816, -3.1791]}
            zoom={13}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <LocationMarker updateFormData={updateFormData} setAddress={setAddress} />
            <RecenterMap position={position} />
            {position && <Marker position={position} />}
          </MapContainer>
        </div>
        <p className="st2-map-hint">Drag the pin to fine-tune the exact spot</p>

        <div className="st2-dt-row">
          <div className="st2-field">
            <label className="st2-label">Date noticed</label>
            
            <input
              type="date"
              value={formData.date || today}
              onChange={(e) => updateFormData({ date: e.target.value })}
            />
          </div>
          <div className="st2-field">
            <label className="st2-label">Approximate time</label>
            <input
              type="time"
              value={formData.time || nowTime}
              onChange={(e) => updateFormData({ time: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="st2-footer">
        <button className="st2-back" onClick={prevStep}>Back</button>
        <button className="st2-continue" onClick={nextStep}>Continue</button>
      </div>

    </div>
  );
}