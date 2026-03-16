import { AppContext } from "../context/AppContext";
import React, { useState, useEffect, useContext } from "react";
import axios from "axios";

const TestDetails = ({ appointment: App, onBack }) => {
  const { API_BASE } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [test, setTest] = useState([]);
  
  const fetchTestDetails = async () => {
    try {
      const res = await axios.get(
        `${API_BASE}/api/test/details/${App.patient_id}/${App.test_name}/${App.mr_no}`
      );
      setTest(res.data);
    } catch (err) {
      console.error("Error fetching test details:", err);
      setError("Failed to load test details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestDetails();
  }, [API_BASE, App.patient_id, App.test_name, App.mr_no]);

  if (loading) return <p className="text-center text-gray-500">Loading...</p>;
  if (error) return <p className="text-center text-red-500">{error}</p>;
  if (!test.length) return <p className="text-center text-gray-500">No data available</p>;

  //  Patient info from the first record
  const patient = test[0];

  return (
    <div className="max-w-6xl mx-auto bg-white shadow-md rounded-lg p-6 border border-gray-200">
      <h2 className="text-xl font-semibold mb-6 text-gray-700">Test Details</h2>

      {/* Show Patient Info only once */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <InfoField label="Name" value={patient.name} />
        <InfoField label="MR-NO." value={patient.mr_no} />
        <InfoField label="Age" value={patient.age} />
        <InfoField label="Gender" value={patient.gender} />
        <InfoField label="Test Name" value={patient.test_name} />
      </div>

      <h2 className="text-md font-semibold text-gray-900 mb-3">Vital Details</h2>
      <div className="overflow-x-auto mb-8">
        <table className="w-full border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="border px-4 py-2 text-left text-sm font-semibold text-gray-900">Parameter</th>
              <th className="border px-4 py-2 text-left text-sm font-semibold text-gray-900">Result</th>
              <th className="border px-4 py-2 text-left text-sm font-semibold text-gray-900">Normal Range</th>
              <th className="border px-4 py-2 text-left text-sm font-semibold text-gray-900">Unit</th>
            </tr>
          </thead>
          <tbody>
            {test.map((item, index) => (
              <VitalRow
                key={index}
                label={item.parameter_name}
                value={item.value}
                normal={item.reference_range}
                unit={item.unit}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Back Button */}
      <div className="flex justify-between">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2 bg-teal-600 text-white rounded-full font-medium shadow hover:bg-teal-700 transition"
        >
          Back
        </button>
      </div>
    </div>
  );
};

const InfoField = ({ label, value }) => (
  <div>
    <p className="text-sm font-semibold text-gray-700 mb-1">{label}</p>
    <input
      type="text"
      value={value || ""}
      readOnly
      className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-700 text-sm bg-gray-50"
    />
  </div>
);

const VitalRow = ({ label, value, normal, unit }) => (
  <tr>
    <td className="border px-4 py-2 text-sm text-gray-600">{label}</td>
    <td className="border px-4 py-2">
      <input
        type="text"
        value={value || ""}
        readOnly
        className="w-full border border-gray-300 rounded-md px-3 py-1 text-sm bg-gray-50"
      />
    </td>
    <td className="border px-4 py-2">
      <input
        type="text"
        value={normal || ""}
        readOnly
        className="w-full border border-gray-300 rounded-md px-3 py-1 text-sm bg-gray-50"
      />
    </td>
    <td className="border px-4 py-2">
      <input
        type="text"
        value={unit || ""}
        readOnly
        className="w-full border border-gray-300 rounded-md px-3 py-1 text-sm bg-gray-50"
      />
    </td>
  </tr>
);

export default TestDetails;
