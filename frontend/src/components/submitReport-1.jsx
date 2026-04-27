const categories = {
  "Traffic & Transport": [
    "Traffic congestion",
    "Road accident",
    "Public transport disruption",
    "Road blockage / obstacle",
  ],
  "Safety & Security": [
    "Suspicious activity",
    "Unsafe area",
    "Crime incident (non-emergency)",
    "Broken streetlights / poor lighting",
  ],
  "Environment": [
    "Air pollution",
    "Noise pollution",
    "Unusual odour / smell",
    "Water pollution / flooding",
  ],
  "Waste & Cleanliness": [
    "Littering",
    "Overflowing bins",
    "Fly-tipping / illegal dumping",
    "Dirty or unsanitary area",
  ],
  "Infrastructure Issues": [
    "Potholes / road damage",
    "Damaged pavement",
    "Broken signs",
    "Faulty public facilities",
  ],
  "Public Health": [
    "Pest sighting",
    "Public hazard",
    "Standing water",
  ],
  "Weather & Natural Events": [
    "Heavy rain",
    "Storm damage",
    "Fallen tree",
  ],
  "Community & Social Issues": [
    "Noise from events",
    "Crowding",
    "Public disturbance",
  ],
  "Utilities & Services": [
    "Power outage",
    "Water leak",
    "Network outage",
  ],
};

const steps = [
  { label: "Problem details", n: 1 },
  { label: "Location & time", n: 2 },
  { label: "Photo & confirm", n: 3 },
];

export default function StepOne({ formData, updateFormData, nextStep }) {
  const handleNext = () => {
    if (!formData.title || !formData.category || !formData.description) {
      alert("Please fill all fields");
      return;
    }
    nextStep();
  };

  return (
    <div className="st1-wrap">

      {/* Stepper */}
      <div className="st1-stepper">
        {steps.map((s, i) => {
          const state = s.n === 1 ? "active" : "idle";
          return (
            <div key={s.n} className="st1-step">
              <div className={`st1-circle ${state}`}>{s.n}</div>
              <div className="st1-step-label">
                <div className={`name ${state === "idle" ? "idle" : ""}`}>{s.label}</div>
              </div>
              {i < steps.length - 1 && <div className="st1-connector" />}
            </div>
          );
        })}
      </div>

      {/* Body */}
      <div className="st1-body">
        <h2 className="st1-heading">Report your problem</h2>
        <p className="st1-sub">Step 1 of 3 — tell us what the issue is</p>

        {/* Category */}
        <div className="st1-field">
          <label className="st1-label">Category</label>
          <select
            value={formData.category}
            onChange={(e) => updateFormData({ category: e.target.value, subcategory: "" })}
          >
            <option value="">Select category</option>
            {Object.keys(categories).map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Subcategory */}
        {formData.category && (
          <div className="st1-field">
            <label className="st1-label">Subcategory</label>
            <select
              value={formData.subcategory || ""}
              onChange={(e) => updateFormData({ subcategory: e.target.value })}
            >
              <option value="">Select subcategory</option>
              {categories[formData.category].map((sub) => (
                <option key={sub}>{sub}</option>
              ))}
            </select>
          </div>
        )}

        {/* Summary */}
        <div className="st1-field">
          <label className="st1-label">Summary</label>
          <p className="st1-hint">e.g. '10 inch pothole on Example St, near post box'</p>
          <input
            type="text"
            maxLength={80}
            value={formData.title}
            onChange={(e) => updateFormData({ title: e.target.value })}
          />
          <span className="st1-counter">{formData.title?.length || 0} / 80</span>
        </div>

        {/* Description */}
        <div className="st1-field">
          <label className="st1-label">Description</label>
          <p className="st1-hint">e.g. 'This pothole has been here for two months and is getting worse'</p>
          <textarea
            maxLength={500}
            value={formData.description}
            onChange={(e) => updateFormData({ description: e.target.value })}
          />
          <span className="st1-counter">{formData.description?.length || 0} / 500</span>
        </div>

        {/* Severity */}
        <div className="st1-field">
          <label className="st1-label">Severity</label>
          <p className="st1-hint">How urgent is this issue?</p>
          <div className="st1-severity">
            {["Low", "Medium", "High"].map((level) => (
              <button
                key={level}
                type="button"
                className={`st1-sev-btn ${formData.severity === level ? "active" : ""}`}
                onClick={() => updateFormData({ severity: level })}
              >
                {level === "High" ? "High — safety risk" : level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="st1-footer">
        <button className="st1-continue" onClick={handleNext}>Continue</button>
      </div>

    </div>
  );
}