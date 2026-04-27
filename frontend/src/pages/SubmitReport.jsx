import { useState } from "react";
import axios from "axios";
import Header from "../components/Header";
import StepOne from "../components/submitReport-1";
import StepTwo from "../components/submitReport-2";
import StepThree from "../components/submitReport-3";
import { useNavigate } from "react-router-dom";

function SubmitReport() {
  const [step, setStep] = useState(1);
const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    subcategory: "",
    description: "",
    severity: "",
    date: new Date().toISOString().split("T")[0],
    time: new Date().toTimeString().slice(0, 5),
    latitude: null,
    longitude: null,
    address: "",
    image: null,
  });

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  const updateFormData = (newData) => {
    setFormData((prev) => ({ ...prev, ...newData }));
  };

  const handleSubmit = async () => {
    try {
      const token = localStorage.getItem("token");

      const data = new FormData();
      data.append("title",       formData.title);
      data.append("category",    formData.category);
      data.append("subcategory", formData.subcategory || "");
      data.append("description", formData.description);
      data.append("severity",    formData.severity || "Low");
      data.append("date",        formData.date || new Date().toISOString().split("T")[0]);
      data.append("time",        formData.time || "00:00");
      data.append("latitude",    formData.latitude);
      data.append("longitude",   formData.longitude);
      data.append("address",     formData.address);

      if (formData.image) {
        data.append("image", formData.image);
      }

      await axios.post("http://localhost:5001/api/reports", data, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });


      alert("Report submitted successfully");
setTimeout(() => navigate("/home"), 1000);
    } catch (err) {
      console.error("Submission error:", err.response?.data || err.message);
      alert("Submission failed: " + (err.response?.data?.message || "Unknown error"));
    }
  };

  return (
    <div>
      <Header />
      {step === 1 && (
        <StepOne
          formData={formData}
          updateFormData={updateFormData}
          nextStep={nextStep}
        />
      )}
      {step === 2 && (
        <StepTwo
          formData={formData}
          updateFormData={updateFormData}
          nextStep={nextStep}
          prevStep={prevStep}
        />
      )}
      {step === 3 && (
        <StepThree
          formData={formData}
          updateFormData={updateFormData}
          onBack={prevStep}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

export default SubmitReport;