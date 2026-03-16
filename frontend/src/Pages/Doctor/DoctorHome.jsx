import React, { useState, useEffect, useContext } from "react";
import { assets } from "../../assets/assets";
import { AppContext } from "../../context/AppContext";
import VitalsDetails from "../../Components/VitalsDetails";
import axios from "axios";

const DoctorHome = () => {
  const { API_BASE, userId } = useContext(AppContext);
  const [count, setCount] = useState(0);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [bookings, setBookings] = useState([]);

  // Restore appointment if page refreshed
  useEffect(() => {
    const saved = localStorage.getItem("selectedAppointment");
    if (saved) {
      setSelectedAppointment(JSON.parse(saved));
    }
  }, []);

  // Fetch Active patients
  useEffect(() => {
    axios
      .get(`${API_BASE}/api/patient/status_active/${userId}`)
      .then((res) => setBookings(res.data))
      .catch((err) => console.error("Failed to fetch history:", err));
  }, [API_BASE, userId]);

  useEffect(() => {
    setCount(bookings.length);
  }, [bookings]);

  // Save selected appointment to localStorage
  useEffect(() => {
    if (selectedAppointment) {
      localStorage.setItem(
        "selectedAppointment",
        JSON.stringify(selectedAppointment)
      );
    }
  }, [selectedAppointment]);

  // Clear appointment on back
  const handleBack = () => {
    setSelectedAppointment(null);
    localStorage.removeItem("selectedAppointment");
  };

  if (selectedAppointment) {
    return (
      <VitalsDetails
        appointment={selectedAppointment}
        onBack={handleBack}
      />
    );
  }

  return (
    <div className="ml-10 space-y-6 ">
      <div className="bg-white rounded-xl shadow-sm max-w-52 h-[100px] shadow-primary ">
        <div className="flex justify-center pt-4 gap-2">
          <img src={assets.appointments_icon} alt="" />
          <span>
            <p className="text-2xl text-gray-800 font-bold">{count}</p>
            <p className="text-gray-500 font-medium">Appointments</p>
          </span>
        </div>
      </div>
      <p className="text-2xl text-gray-500 font-semibold mt-0 mb-2">
        Pending Patient List
      </p>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden max-w-6xl shadow-primary">
        <div className="flex items-center gap-3 px-5 py-4 border-b">
          <img src={assets.list_icon} alt="list" />
          <p className="text-lg font-semibold text-gray-700">Patients List</p>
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
                src={item.patient_picture}
                alt={item.patient_name}
              />
              <div>                
                <p className="text-gray-800 font-medium">{item.patient_name}</p>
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

export default DoctorHome;
