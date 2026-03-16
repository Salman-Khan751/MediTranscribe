import React, { useEffect, useState, useContext } from "react";
import { assets } from "../../assets/assets";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import {
  XCircle,
  CheckCircle,
  Clock,
  Hourglass
} from "lucide-react";

const UserHome = () => {
  const { API_BASE, userId } = useContext(AppContext);
  const [bookings, setBookings] = useState([]);

  // helper to render status UI
 const renderStatus = (status) => {
  switch (status) {
    case "cancelled":
      return <XCircle className="w-10 h-10 text-red-500" />;
    case "completed":
      return <CheckCircle className="w-10 h-10 text-green-500" />;
    case "pending":
      return <Clock className="w-10 h-10 text-yellow-500" />;
    case "active":
      return <Hourglass className="w-10 h-10 text-blue-500" />;
    default:
      return <span>---</span>;
  }
};
  // Refresh bookings after cancel
  const refreshBookings = async () => {
    const res = await axios.get(`${API_BASE}/api/bookings/last-ten-visits/${userId}`);
    setBookings(res.data);
  };

  // Cancel Appointment
  const appointmentCancel = async (id) => {
    try {
      await axios.post(`${API_BASE}/app_Cancel/${id}`);
      alert("Appointment cancelled successfully!");
      refreshBookings(); // refresh UI
    } catch (err) {
      console.error("Error Canceling Appointment:", err);
      alert("Failed to cancel the appointment.");
    }
  };

  useEffect(() => {
    refreshBookings();
  }, []);

  return (
    <div className="m-5 space-y-8 w-full max-w-6xl">
      {/* Latest Booking Section */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden shadow-primary">
        
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b">
          <img src={assets.list_icon} alt="list" />
          <p className="text-lg font-semibold text-gray-700">Last Visits</p>
        </div>

        {/* Booking List */}
        <div className="divide-y max-h-[540px] overflow-y-auto">
          {bookings.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between py-5 px-5 hover:bg-[#f2f3ff] transition-all"
            >
              <div className="flex items-center gap-4">
                <img
                  className="rounded-full w-12 h-12 border border-gray-200"
                  src={item.doctor_path}
                  alt={item.doctor_name}
                />
                <div>
                  <p className="text-gray-800 font-medium">{item.doctor_name}</p>
                  <p className="text-gray-500 text-sm">
                    {item.date} & {item.time}
                  </p>                  
                </div>
              </div>

              <div className="mr-6">
                {item.status === "pending" || item.status === "active" ? (
                  <button
                    className="text-blue-500 border border-gray-900 rounded-full hover:bg-primary hover:text-white px-2 py-1"
                    onClick={() => appointmentCancel(item.id)}
                  >
                    Cancel
                  </button>
                ) : (
                  <span>{renderStatus(item.status)}</span>
                )}
              </div>

            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UserHome;

