import React, { useState, useEffect, useContext } from "react";
import { assets } from "../../assets/assets";
import { AppContext } from "../../context/AppContext";
import AppointmentDetail from "../../Components/AppointmentDetail";
import Prescription from "../../Components/Prescription";
import axios from "axios";

const UserHistory = () => {
  const { API_BASE, userId } = useContext(AppContext);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showPrescription, setShowPrescription] = useState(false);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    axios
      .get(`${API_BASE}/api/last-status_completed/${userId}`)
      .then((res) => setBookings(res.data))
      .catch((err) => console.error("Failed to fetch history:", err));
  }, [API_BASE, userId]);

  if (showPrescription && selectedAppointment) {
    return (
      <Prescription
        appointment={selectedAppointment}
        onBack={() => setShowPrescription(false)}
      />
    );
  }

  if (selectedAppointment) {
    return (
      <AppointmentDetail
        appointment={selectedAppointment}
        onBack={() => setSelectedAppointment(null)}
        onShowPrescription={(appt) => {
          setSelectedAppointment(appt);
          setShowPrescription(true);
        }}
      />
    );
  }

  return (
    <div className="m-10 space-y-8">
      <div className="bg-white rounded-xl shadow-sm overflow-hidden max-w-6xl shadow-primary">
        <div className="flex items-center gap-3 px-5 py-4 border-b">
          <img src={assets.list_icon} alt="list" />
          <p className="text-lg font-semibold text-gray-700">History</p>
        </div>

        <div className="divide-y max-h-[450px] overflow-y-auto">
          {bookings.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedAppointment(item)}
              className="flex items-center gap-4 py-4 px-5 cursor-pointer hover:bg-[#f2f3ff]"
            >
              <img
                className="rounded-full w-10 h-10 border"
                src={item.doctor_picture}
                alt={item.doctor_name}
              />
              <div>
                <p className="text-gray-800 font-medium">{item.doctor_name}</p>
                <p className="text-gray-500 text-sm">
                  {item.date} & {item.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UserHistory;
