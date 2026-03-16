import React, { useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import { toast } from "react-hot-toast"; 

const testParameters = {
  "Blood Test": [
    { key: "hemoglobin", name: "Hemoglobin (Hb)", range: "13.5 - 17.5", unit: "g/dL" },
    { key: "rbc", name: "Red Blood Cell (RBC)", range: "4.7 - 6.1", unit: "million/μL" },
    { key: "wbc", name: "White Blood Cell (WBC)", range: "4,500 - 11,000", unit: "cells/μL" },
    { key: "platelet", name: "Platelet Count", range: "150,000 - 450,000", unit: "cells/μL" },
    { key: "hematocrit", name: "Hematocrit (Hct)", range: "40.7 - 50.3", unit: "%" },
  ],

  "Urine Test": [
    { key: "color", name: "Color", range: "Yellow - Amber", unit: "" },
    { key: "ph", name: "pH", range: "4.6 - 8.0", unit: "" },
    { key: "protein", name: "Protein", range: "Negative", unit: "" },
    { key: "glucose", name: "Glucose", range: "Negative", unit: "" },
  ],

  "Liver Function Test (LFT)": [
    { key: "alt", name: "ALT (SGPT)", range: "7 – 56", unit: "U/L" },
    { key: "ast", name: "AST (SGOT)", range: "10 – 40", unit: "U/L" },
    { key: "alkphos", name: "Alkaline Phosphatase", range: "44 – 147", unit: "U/L" },
    { key: "bilirubin", name: "Total Bilirubin", range: "0.1 – 1.2", unit: "mg/dL" },
    { key: "albumin", name: "Albumin", range: "3.5 – 5.0", unit: "g/dL" },
  ],

  "Renal Function Test (RFT)": [
    { key: "creatinine", name: "Serum Creatinine", range: "0.6 – 1.3", unit: "mg/dL" },
    { key: "bun", name: "Blood Urea Nitrogen (BUN)", range: "7 – 20", unit: "mg/dL" },
    { key: "sodium", name: "Sodium (Na⁺)", range: "135 – 145", unit: "mEq/L" },
    { key: "potassium", name: "Potassium (K⁺)", range: "3.5 – 5.0", unit: "mEq/L" },
    { key: "chloride", name: "Chloride (Cl⁻)", range: "96 – 106", unit: "mEq/L" },
  ],
};
const ReceptionistAddTest = () => {
  const { API_BASE, userId } = useContext(AppContext);
  const location = useLocation();
  const patientData = location.state?.patient;

  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    mrNo: "",
    appointment_id: "",
    patient_id: "",
    date: "",
    receptionist_id: userId,
    doctor: "",
    testName: "Blood Test",
    results: {},
  });

  useEffect(() => {
    if (patientData) {
      setFormData((prev) => ({
        ...prev,
        name: patientData.patient_name || "",
        age: patientData.patient_age || "",
        gender: patientData.patient_gender || "",
        mrNo: patientData.mr_no || "",
        date: patientData.date || "",
        doctor: patientData.doctor_name || "",
        appointment_id: patientData.id || "",
        patient_id: patientData.patient_id || "",
      }));
    }
  }, [patientData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "testName") {
      const newResults = {};
      testParameters[value].forEach((p) => (newResults[p.key] = ""));
      setFormData({ ...formData, [name]: value, results: newResults });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleResultChange = (e, key) => {
    setFormData({
      ...formData,
      results: { ...formData.results, [key]: e.target.value },
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();

    // Convert results to parameters array
    const parameters = testParameters[formData.testName].map((param) => ({
      parameter_name: param.name,
      value: formData.results[param.key] || "",
      unit: param.unit,
      reference_range: param.range,
    }));

    const payload = {
      appointment_id: formData.appointment_id,
      patient_id: formData.patient_id,
      receptionist_id: Number(formData.receptionist_id),
      test_name: formData.testName,
      date: formData.date,
      parameters,
    };

    console.log("Posting Payload:", payload);

    try {
      const res = await axios.post(`${API_BASE}/api/tests`, payload);
      console.log(" Saved:", res.data);
      toast.success("Test and parameters saved successfully!")      
    } catch (err) {
      toast.error("Error saving test.")
      console.error(" Error saving test:", err);      
    }
  };

  return (
    <div className="w-full max-w-[1200px] m-5">
      <p className="mb-3 text-lg font-medium">Add Test</p>
      <div className="bg-white p-4 rounded-lg shadow">
        <form onSubmit={handleSave} className="space-y-6">
          <p className="mb-3 text-lg font-medium px-4">Patient Info</p>
          <div className="grid grid-cols-5 gap-4">
            <div>
              <p>Name</p>
              <input name="name" value={formData.name} onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2" />
            </div>
            <div>
              <p>Age</p>
              <input name="age" value={formData.age} onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2" />
            </div>
            <div>
              <p>Gender</p>
              <select name="gender" value={formData.gender} onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2">
                <option>Male</option>
                <option>Female</option>
              </select>
            </div>
            <div>
              <p>MR NO.</p>
              <input name="mrNo" value={formData.mrNo} onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2" />
            </div>
            <div>
              <p>Date</p>
              <input name="date" value={formData.date} onChange={handleChange}
                type="date" className="w-[150px] border border-gray-300 rounded px-3 py-2" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border border-gray-200 text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-2 border">Parameter</th>
                  <th className="p-2 border">Result</th>
                  <th className="p-2 border">Normal Range</th>
                  <th className="p-2 border">Unit</th>
                </tr>
              </thead>
              <tbody>
                {testParameters[formData.testName]?.map((param) => (
                  <tr key={param.key}>
                    <td className="border p-2">{param.name}</td>
                    <td className="border p-2">
                      <input
                        value={formData.results[param.key] || ""}
                        onChange={(e) => handleResultChange(e, param.key)}
                        className="w-full border rounded px-2 py-1"
                      />
                    </td>
                    <td className="border p-2">{param.range}</td>
                    <td className="border p-2">{param.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <p>Doctor</p>
              <input
                name="Doctor"
                placeholder="Doctor"
                value={formData.doctor}
                onChange={handleChange}
                className="border border-gray-300 rounded px-3 py-2"
              />
            </div>

            <div>
              <p>Test Name</p>
              <select
                name="testName"
                value={formData.testName}
                onChange={handleChange}
                className="border border-gray-300 rounded px-3 py-2"
              >
                {Object.keys(testParameters).map((test) => (
                  <option key={test}>{test}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              className="px-10 py-2 bg-primary text-white rounded-full hover:bg-primary/90"
            >
              Add Test
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReceptionistAddTest;
