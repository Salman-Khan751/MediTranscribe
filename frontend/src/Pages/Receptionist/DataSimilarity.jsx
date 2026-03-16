import React, { useState, useContext, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import { toast } from "react-hot-toast";

const DataSimilarity = () => {
  const navigate = useNavigate();
  const { API_BASE } = useContext(AppContext);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");

  // ===============================
  // Fetch completed appointments
  // ===============================
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/appointment/completed`);
        setAppointments(res.data || []);
      } catch (err) {
        toast.error("Failed to load appointments");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [API_BASE]);

  // ===============================
  // Allow ONLY 2 selections
  // ===============================
  const handleCheckbox = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
      return;
    }

    if (selectedIds.length === 2) {
      toast.error("You can compare only 2 appointments at a time");
      return;
    }

    setSelectedIds([...selectedIds, id]);
  };

  // ===============================
  // Data Navigation (EXACTLY 2)
  // ===============================
  const handleRX = () => {
    if (selectedIds.length !== 2) {
      toast.error("Please select exactly 2 appointments");
      return;
    }
    navigate(`/FullDatasimilarity?ids=${selectedIds.join(",")}`);
  };

  // ===============================
  // Format date & time
  // ===============================
  const formatDate = (dateStr, timeStr) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    const d = date.toLocaleDateString();
    return timeStr ? `${d} ${timeStr.slice(0, 5)}` : d;
  };

  // ===============================
  // Filter appointments by patient name
  // ===============================
  const filteredAppointments = useMemo(() => {
    if (!search.trim()) return appointments;

    return appointments.filter(item =>
      item.patient_name
        ?.toLowerCase()
        .includes(search.trim().toLowerCase())
    );
  }, [appointments, search]);


  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow border border-gray-200">

      {/* ================= HEADER ================= */}
      <div className="px-6 py-4 border-b bg-gray-50">        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Previous Appointments
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Select exactly <span className="font-semibold text-blue-600">2</span> appointments to compare prescriptions
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name..."
              className="w-full pl-10 pr-4 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <svg
              className="absolute left-3 top-2.5 h-4 w-4 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* ================= TABLE ================= */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="w-14 px-6 py-3 text-xs text-gray-500 uppercase">Select</th>
              <th className="px-6 py-3 text-left text-xs text-gray-500 uppercase">Patient</th>
              <th className="px-6 py-3 text-left text-xs text-gray-500 uppercase">Doctor</th>
              <th className="px-6 py-3 text-left text-xs text-gray-500 uppercase">Date & Time</th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAppointments.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                  No appointments match your search
                </td>
              </tr>
            ) : (
              filteredAppointments.map(item => {
                const isSelected = selectedIds.includes(item.id);
                const disableCheckbox =
                  !isSelected && selectedIds.length === 2;

                return (
                  <tr
                    key={item.id}
                    className={`cursor-pointer hover:bg-blue-50 ${
                      isSelected ? "bg-blue-100" : ""
                    }`}
                    onClick={() => handleCheckbox(item.id)}
                  >
                    <td
                      className="px-6 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={disableCheckbox}
                        onChange={() => handleCheckbox(item.id)}
                        className="w-4 h-4 text-blue-600 rounded disabled:opacity-40"
                      />
                    </td>

                    <td className="px-2 py-2">
                      <div className="flex items-center">
                        <img
                          className="h-10 w-10 rounded-full"
                          src={item.patient_picture || "/default-avatar.png"}
                          alt=""
                          onError={(e) => (e.target.src = "/default-avatar.png")}
                        />
                        <span className="ml-3 text-sm font-medium text-gray-900">
                          {item.patient_name}
                        </span>
                      </div>
                    </td>

                    <td className="px-2 py-2">
                      <div className="flex items-center">
                        <img
                          className="h-10 w-10 rounded-full"
                          src={item.doctor_picture || "/default-avatar.png"}
                          alt=""
                          onError={(e) => (e.target.src = "/default-avatar.png")}
                        />
                        <span className="ml-3 text-sm font-medium text-gray-900">
                          {item.doctor_name}
                        </span>
                      </div>
                    </td>

                    <td className="px-2 py-2 text-sm text-gray-700">
                      {formatDate(item.date, item.time)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ================= ACTION BAR ================= */}
      {selectedIds.length === 2 && (
        <div className="px-6 py-4 bg-blue-50 border-t border-blue-200 flex justify-between items-center">
          <span className="text-sm font-medium text-blue-700">
            2 appointments selected
          </span>
          <button
            onClick={handleRX}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition"
          >
            Data Similarity
          </button>
        </div>
      )}
    </div>
  );
};

export default DataSimilarity;
