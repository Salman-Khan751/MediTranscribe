import React, { useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import axios from "axios"; 

const NurseAddVitals = () => {
  const location = useLocation();
  const patientData = location.state?.patient;

  const { API_BASE, userId } = useContext(AppContext);

  const [formData, setFormData] = useState({
    appointment_id: "",
    nurse_id: "",
    BP_systolic: "",
    BP_diastolic: "",
    weight: "",
    temperature: "",

    // extra fields (UI only, not sent to backend)
    name: "",
    age: "",
    gender: "",
    mrNo: "",
    date: "",    
  });

  //  Pre-fill form with patient data
  useEffect(() => {
    if (patientData) {
      setFormData((prev) => ({
        ...prev,
        appointment_id: patientData.id || "",
        name: patientData.patient_name || "",
        age: patientData.patient_age || "",
        gender: patientData.patient_gender || "",
        mrNo: patientData.mr_no || "",
        date: patientData?.date || "",
        nurse_id: userId || "",        
      }));
    }
  }, [patientData, userId]);

 //  Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

//  Save data
  const handleSave = async (e) => {
    e.preventDefault();

    // only DB fields
    const payload = {
      appointment_id: formData.appointment_id,
      nurse_id: formData.nurse_id,
      BP_systolic: formData.BP_systolic,
      BP_diastolic: formData.BP_diastolic,
      weight: formData.weight,
      temperature: formData.temperature,
    };

    console.log("Saving to DB:", payload);

    try {
      const res = await axios.post(`${API_BASE}/add_vitals`, payload);
      console.log("Saved to DB:", res.data);
      alert("Vitals saved successfully!");
    } catch (err) {
      console.error("Error saving data:", err);
      alert("Failed to save vitals.");
    }
  };


  return (
    <div className="w-full max-w-[1100px] m-5">
      <p className="mb-3 text-lg font-semibold text-gray-700">
        Recording Patient Vitals
      </p>
      <div className="bg-white p-6 rounded-xl shadow-md">
        <form onSubmit={handleSave} className="space-y-6">
          {/* Patient Info */}
          <p className="mb-3 text-lg font-medium ">Patient Info</p>          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="mb-1 text-sm font-medium">Patient Name</p>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                type="text"
                required
                disabled
              />
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">MR-NO.</p>
              <input
                name="mrNo"
                value={formData.mrNo}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                type="text"
                required
                disabled
              />
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">Patient Age</p>
              <input
                name="age"
                value={formData.age}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                type="number"
                disabled
              />
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">Gender</p>
              <select
                name="gender"
                value={formData.gender}
                disabled
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>

          {/* Vitals Table */}
          <div className="overflow-x-auto">
            <table className="w-full border border-gray-200 text-sm rounded-lg">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-2 border">Vital Sign</th>
                  <th className="p-2 border">Measurement</th>
                  <th className="p-2 border">Unit</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "BP_systolic", name: "BP_systolic", unit: "mmHg", placeholder: "120" },
                  { label: "BP_diastolic", name: "BP_diastolic", unit: "mmHg", placeholder: "80" },
                  { label: "Weight", name: "weight", unit: "lb", placeholder: "154.3 lb" },
                  { label: "Temperature", name: "temperature", unit: "°F/°C", placeholder: "98.6 (37)" },
                ].map((vital, idx) => (
                  <tr key={idx}>
                    <td className="border p-2">{vital.label}</td>
                    <td className="border p-2">
                      <input
                        name={vital.name}
                        value={formData[vital.name]}
                        onChange={handleChange}
                        className="w-full border rounded px-2 py-1"
                        placeholder={vital.placeholder}
                      />
                    </td>
                    <td className="border p-2">{vital.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Date */}
          <div>
            <p className="mb-1 text-sm font-medium">Date</p>
            <input
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              type="date"
            />

          </div>

          {/* Submit */}
          <div className="flex justify-center">
            <button
              type="submit"
              className="px-10 py-2 bg-primary text-white rounded-full hover:bg-primary/90 transition"
            >
              Save Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NurseAddVitals;
