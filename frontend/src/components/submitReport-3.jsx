// import { useState } from "react";


// function StepThree({ formData, updateFormData, onBack, onSubmit }) {

//   const [preview, setPreview] = useState(formData.image || null);

//   const handleImageChange = (file) => {
//     if (!file) return;

//     updateFormData({ image: file });

//     const previewUrl = URL.createObjectURL(file);
//     setPreview(previewUrl);
//   };

//   const handleFileInput = (e) => {
//     handleImageChange(e.target.files[0]);
//   };

//   const handleDrop = (e) => {
//     e.preventDefault();
//     handleImageChange(e.dataTransfer.files[0]);
//   };

//   const handleDragOver = (e) => {
//     e.preventDefault();
//   };

//   const handleSubmitClick = () => {
//     if (!formData.image) {
//       alert("Please upload an image");
//       return;
//     }

//     onSubmit();
//   };

//   return (
//     <div className="form-wrapper">

//       {/* Progress */}
//       <div className="steps">
//         <span className="step completed"></span>
//         <span className="step completed"></span>
//         <span className="step active"></span>
//       </div>

//       <h2>Report Your Problem</h2>

//       {/* Upload Box */}
//       <div
//         className="upload-box"
//         onDrop={handleDrop}
//         onDragOver={handleDragOver}
//       >
//         {preview ? (
//           <img src={preview} alt="Preview" className="preview-image" />
//         ) : (
//           <p className="upload-placeholder">Upload</p>
//         )}
//       </div>

//       {/* Hidden File Input */}
//       <input
//         type="file"
//         accept="image/*"
//         id="fileInput"
//         style={{ display: "none" }}
//         onChange={handleFileInput}
//       />

//       <label htmlFor="fileInput" className="secondary-btn">
//         Upload Image
//       </label>

//       {/* Buttons */}
//       <div className="button-row">

//         <button className="secondary-btn" onClick={onBack}>
//           Back
//         </button>

//         <button
//           className="continue-btn"
//           onClick={handleSubmitClick}
//         >
//           Submit
//         </button>

//       </div>

//     </div>
//   );
// }

// export default StepThree;


import { useState, useRef } from "react";

const steps = [
  { label: "Problem details", n: 1 },
  { label: "Location & time", n: 2 },
  { label: "Photo & confirm", n: 3 },
];

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M2 7l3.5 3.5L12 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const UploadIcon = () => (
  <svg className="st3-upload-icon" width="28" height="28" viewBox="0 0 24 24" fill="none">
    <path d="M12 16V8M12 8l-3 3M12 8l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="3" y="16" width="18" height="4" rx="1" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

const severityClass = (s) => {
  if (!s) return "";
  return s.toLowerCase();
};

export default function StepThree({ formData, updateFormData, onBack, onSubmit }) {
  const [preview, setPreview] = useState(formData.image ? URL.createObjectURL(formData.image) : null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handleImageChange = (file) => {
    if (!file) return;
    updateFormData({ image: file });
    setPreview(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleImageChange(e.dataTransfer.files[0]);
  };

  const handleSubmitClick = () => {
    onSubmit();
  };

  const formatDateTime = () => {
    if (!formData.date) return "—";
    const d = new Date(formData.date);
    const dateStr = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return formData.time ? `${dateStr}, ${formData.time}` : dateStr;
  };

  const reviewRows = [
    { key: "Category", val: formData.category || "—" },
    { key: "Summary", val: formData.title || "—" },
    { key: "Severity", val: formData.severity || "—", colored: true },
    { key: "Location", val: formData.address ? formData.address.split(",")[0] : "—" },
    { key: "Date & time", val: formatDateTime() },
    { key: "Photo", val: preview ? "Attached" : "None attached" },
  ];

  return (
    <div className="st3-wrap">

      {/* Stepper */}
      <div className="st3-stepper">
        {steps.map((s, i) => {
          const state = s.n < 3 ? "done" : "active";
          return (
            <div key={s.n} className="st3-step">
              <div className={`st3-circle ${state}`}>
                {state === "done" ? <CheckIcon /> : s.n}
              </div>
              <div className="st3-step-label">
                <div className="name">{s.label}</div>
              </div>
              {i < steps.length - 1 && <div className="st3-connector" />}
            </div>
          );
        })}
      </div>

      {/* Body */}
      <div className="st3-body">
        <h2 className="st3-heading">Photo &amp; confirm</h2>
        <p className="st3-sub">Step 3 of 3 — attach a photo and review before submitting</p>

        {/* Photo upload */}
        <div className="st3-photo-label">
          Photo <span>(optional)</span>
        </div>

        <div
          className={`st3-dropzone ${preview ? "has-preview" : ""} ${dragging ? "dragging" : ""}`}
          onClick={() => inputRef.current.click()}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
        >
          {preview ? (
            <img src={preview} alt="Preview" />
          ) : (
            <>
              <UploadIcon />
              <p className="st3-upload-text">Click to upload or drag and drop</p>
              <p className="st3-upload-hint">PNG, JPG up to 10MB</p>
            </>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => handleImageChange(e.target.files[0])}
        />

        <p className="st3-photo-tip">A clear photo helps admin verify and prioritise your report faster.</p>

        {/* Review */}
        <div className="st3-review-heading">Review your report</div>
        <div className="st3-review-table">
          {reviewRows.map(({ key, val, colored }) => (
            <div key={key} className="st3-review-row">
              <span className="st3-review-key">{key}</span>
              <span className={`st3-review-val ${colored ? severityClass(val) : ""}`}>{val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="st3-footer">
        <button className="st3-back" onClick={onBack}>Back</button>
        <button className="st3-submit" onClick={handleSubmitClick}>Submit report</button>
      </div>

    </div>
  );
}