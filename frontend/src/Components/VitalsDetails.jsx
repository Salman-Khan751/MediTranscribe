import React, { useState, useContext, useEffect } from "react";
import axios from "axios";
import Consultation from "./Consultation";
import LabTestList from "./LabTestList";
import Queary from "./Queary";
import AllQuery from "./AllQuery";
import { AppContext } from "../context/AppContext";

const VitalsDetails = ({ appointment: propAppointment, onBack }) => {

  const { API_BASE } = useContext(AppContext);

  const [vitalDetail, setVitalDetail] = useState(null);
  const [mode, setMode] = useState(null); // "consultation" or "labtest"

  // Load appointment from props OR localStorage
  const [appointment, setAppointment] = useState(() => {
    if (propAppointment) return propAppointment;
    const saved = localStorage.getItem("selectedAppointment");
    return saved ? JSON.parse(saved) : null;
  });

  // Save appointment to localStorage when prop updates
  useEffect(() => {
    if (propAppointment) {
      setAppointment(propAppointment);
      localStorage.setItem("selectedAppointment", JSON.stringify(propAppointment));
    }
  }, [propAppointment]);

  // Fetch vitals for current appointment
  useEffect(() => {
    if (!appointment?.id) return;
    axios
      .get(`${API_BASE}/api/patient/vital/${appointment.id}`)
      .then((res) => setVitalDetail(res.data))
      .catch((err) => console.error("Failed to fetch vitalDetail:", err));
  }, [appointment?.id, API_BASE]);

  if (!vitalDetail) {
    return <p>Loading vitals...</p>;
  }

  // Clear mode and go back to VitalsDetails
  const handleBack = () => setMode(null);

  // Conditional rendering
  if (mode === "consultation") {
    return <Consultation appointment={appointment} onBack={handleBack} />;
  }
  if (mode === "labtest") {
    return <LabTestList appointment={appointment} onBack={handleBack} />;
  }
  if (mode === "query") {
    return <Queary appointment={appointment} onBack={handleBack} />;
  }
   if (mode === "allquery") {
    return <AllQuery appointment={appointment} onBack={handleBack} />;
  }
  if (!appointment) return null;

  return (
    <div className="w-[1170px] p-6 bg-white rounded-lg shadow-md border border-gray-200">
      <div className="grid grid-cols-4 gap-6 mb-8">
        <InfoField label="Patient name" value={appointment.patient_name} />
        <InfoField label="MR-NO." value={appointment.mr_no} />
        <InfoField label="Patient Age" value={appointment.patient_age} />
        <InfoField label="Gender" value={appointment.gender} />
      </div>

      <h2 className="text-md font-medium text-gray-700 mb-3">Vital Details</h2>
      <div className="overflow-x-auto mb-8">
        <table className="w-full border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="border px-4 py-2 text-left text-sm font-medium text-gray-700">
                Vital Sign
              </th>
              <th className="border px-4 py-2 text-left text-sm font-medium text-gray-700">
                Measurement
              </th>
              <th className="border px-4 py-2 text-left text-sm font-medium text-gray-700">
                Unit
              </th>
            </tr>
          </thead>
          <tbody>
            <VitalRow label="BP_systolic" value={vitalDetail[0]?.BP_systolic || 120} unit="mmHg" />
            <VitalRow label="BP_diastolic" value={vitalDetail[0]?.BP_diastolic || 90} unit="mmHg" />
            <VitalRow label="Weight" value={vitalDetail[0]?.weight || "70"} unit="lb" />
            <VitalRow label="Temperature" value={vitalDetail[0]?.temperature || "98.6"} unit="°F/°C" />
          </tbody>
        </table>
      </div>

      <div className="mb-8">
        <InfoField
          label="Date"
          value={`${appointment.date}  ||  ${appointment.time}`}
        />
      </div>

      {/* Buttons */}
      <div className="flex gap-4">
        <button
          onClick={() => setMode("labtest")}
          className="px-8 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
        >
          Check Lab Test Report
        </button>
        <button
          onClick={() => setMode("consultation")}
          className="px-8 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
        >
          Start Check-Up
        </button>
        <button
          onClick={() => setMode("query")}
          className="px-8 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
        >
          Query
        </button>
        <button
          onClick={() => setMode("allquery")}
          className="px-8 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
        >
          AllQuery
        </button>
        <button
          onClick={onBack}
          className="px-8 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
        >
          ← Back
        </button>
      </div>
    </div>
  );
};

const InfoField = ({ label, value }) => (
  <div>
    <p className="text-sm text-gray-500 mb-1">{label}</p>
    <input
      type="text"
      value={value}
      readOnly
      className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-700 text-sm bg-gray-50"
    />
  </div>
);

const VitalRow = ({ label, value, unit }) => (
  <tr>
    <td className="border px-4 py-2 text-sm text-gray-600">{label}</td>
    <td className="border px-4 py-2">
      <input
        type="text"
        value={value}
        readOnly
        className="w-full border border-gray-300 rounded-md px-3 py-1 text-sm bg-gray-50"
      />
    </td>
    <td className="border px-4 py-2 text-sm text-gray-700">{unit}</td>
  </tr>
);

export default VitalsDetails;
