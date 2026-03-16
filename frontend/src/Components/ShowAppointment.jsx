import React, { useState, useContext, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import axios from "axios";
import { toast } from "react-hot-toast";

const ShowAppointment = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { API_BASE } = useContext(AppContext);

  const doctorId = searchParams.get("doctorId");
  const patientId = searchParams.get("patientId");

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);

  // Fetch appointments
  useEffect(() => {
    const fetchData = async () => {
      if (!doctorId || !patientId) return;

      try {
        setLoading(true);
        const res = await axios.get(
          `${API_BASE}/api/patient/status_Completed_With_Same_Doctor/${doctorId}/${patientId}`
        );
        setAppointments(res.data);
      } catch (err) {
        toast.error("Failed to load appointments");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [doctorId, patientId, API_BASE]);

  // Handle checkbox click
  const handleCheckbox = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectedIds.length === appointments.length) {
      setSelectedIds([]); 
    } else {
      setSelectedIds(appointments.map(app => app.id));
    }
  };

  // Handle RX button click
  const handleRX = () => {
    if (selectedIds.length < 2) {
      return;
    }
    navigate(`/rx-similarity?ids=${selectedIds.join(",")}`);
  };

  // Format date and time
  const formatDate = (dateStr, timeStr) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    const formatted = date.toLocaleDateString();
    return timeStr ? `${formatted} ${timeStr.substring(0, 5)}` : formatted;
  };

  // Show loading
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Show error if no IDs
  if (!doctorId || !patientId) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-gray-600">Missing doctor or patient information.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <h2 className="text-lg font-semibold text-gray-800">Previous Appointments</h2>
        <p className="text-sm text-gray-600 mt-1">
          Select at least 2 appointments for RX Analysis
        </p>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="w-12 px-6 py-3">
                <input
                  type="checkbox"
                  checked={appointments.length > 0 && selectedIds.length === appointments.length}
                  onChange={handleSelectAll}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Doctor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date & Time</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {appointments.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center">
                  <div className="text-gray-500">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p className="mt-2">No previous appointments found</p>
                  </div>
                </td>
              </tr>
            ) : (
              appointments.map((item) => (
                <tr
                  key={item.id}
                  className={`hover:bg-[#f2f3ff] cursor-pointer ${selectedIds.includes(item.id) ? 'bg-blue-50' : ''}`}
                  onClick={() => handleCheckbox(item.id)}
                >
                  <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => handleCheckbox(item.id)}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <img
                        className="h-10 w-10 rounded-full"
                        src={item.patient_picture || "/default-avatar.png"}
                        alt={item.patient_name}
                        onError={(e) => e.target.src = "/default-avatar.png"}
                      />
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{item.patient_name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <img
                        className="h-10 w-10 rounded-full"
                        src={item.doctor_picture || "/default-avatar.png"}
                        alt={item.doctor_name}
                        onError={(e) => e.target.src = "/default-avatar.png"}
                      />
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{item.doctor_name}</div>
                        <div className="text-sm text-gray-500">Doctor</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">
                      {formatDate(item.date, item.time)}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* Action bar when selected */}
      {selectedIds.length >= 2 && (
        <div className="px-6 py-3 bg-blue-50 border-b border-blue-100">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm font-medium text-blue-700">
                {selectedIds.length} appointment(s) selected
              </span>
            </div>
            <button
              onClick={handleRX}
              className="px-4 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              RX Analysis
            </button>
          </div>
        </div>
      )}

      {/* Mobile action bar */}
      {selectedIds.length >= 2 && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg p-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-700">{selectedIds.length} selected</span>
            <button
              onClick={handleRX}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
            >
              RX Analysis
            </button>
          </div>
        </div>
      )}  

      <div>
        <h1>Hello</h1>
        <input
          type="checkbox"
          // checked={selectedIds.includes(item.id)}
          // onChange={() => handleCheckbox(item.id)}
          className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
        />
      </div>

    </div>
  );
};

export default ShowAppointment;