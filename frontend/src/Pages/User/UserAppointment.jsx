import { useState, useEffect, useContext } from "react";
import { assets } from "../../assets/assets";
import { AppContext } from "../../context/AppContext";
import AppointmentDetail from "../../Components/AppointmentDetail";
import axios from "axios";
import {
  XCircle,
  CheckCircle,
  Clock,
  Hourglass
} from "lucide-react";


const UserAppointment = () => {
  const { API_BASE, userId } = useContext(AppContext);
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(
    JSON.parse(localStorage.getItem("selectedAppointment")) || null
  );

  useEffect(() => {
    axios
      .get(`${API_BASE}/api/last-all-visits/${userId}`)
      .then((res) => setAppointments(res.data))
      .catch((err) => console.error("Failed to fetch appointments:", err));
  }, [API_BASE, userId]);

  // persist selectedAppointment in localStorage
  useEffect(() => {
    if (selectedAppointment) {
      localStorage.setItem("selectedAppointment", JSON.stringify(selectedAppointment));
    } else {
      // localStorage.removeItem("selectedAppointment");
    }
  }, [selectedAppointment]);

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

  if (selectedAppointment) {
    return (
      <AppointmentDetail
        appointment={selectedAppointment}
        onBack={() => setSelectedAppointment(null)}        
      />
    );
  }

  return (
    <div className="w-full max-w-6xl m-5">
      <p className="mb-3 text-lg font-medium">All Appointments</p>

      <div className="bg-white rounded shadow-primary text-sm 
      max-h-[80vh] min-h-[60vh] overflow-y-scroll">
        <div
          className="hidden sm:grid grid-cols-[0.5fr_3fr_1fr_3fr_3fr_1fr_1fr] py-3 
        px-6 border-b font-medium text-gray-700">
          <p>#</p>
          <p>Patient</p>
          <p>Age</p>
          <p>Date & Time</p>
          <p>Doctor</p>
          <p>Status</p>
          <p>Prescription</p>
        </div>

        {appointments.map((item, index) => (
          <div
            key={item.id}
            className="flex flex-wrap justify-between sm:grid 
            sm:grid-cols-[0.5fr_3fr_1fr_3fr_3fr_1fr_1fr] items-center text-gray-600 py-3 px-6 hover:bg-[#f2f3ff]"
          >
            <p className="max-sm:hidden">{index + 1}</p>
            <div className="flex items-center gap-5">
              <img
                className="w-8 h-8 rounded-full"
                src={item.patient_picture}
                alt={item.patient_name}
              />
              <p>{item.patient_name}</p>
            </div>
            <p className="max-sm:hidden">{item.patient_age}</p>
            <p>
              {item.date} & {item.time}
            </p>
            <div className="flex items-center gap-5">
              <img
                className="w-8 h-8 rounded-full bg-gray-200"
                src={item.doctor_picture}
                alt={item.doctor_name}
              />
              <p>{item.doctor_name}</p>
            </div>
            <div className="mr-3">{renderStatus(item.status)}</div>
            <div className="ml-1 mr-2">
              {item.status === "completed" ? (
                <button
                  className="text-blue-500 rounded-full hover:bg-primary hover:text-white px-2 py-1"
                  onClick={() => setSelectedAppointment(item)}
                >
                  Check
                </button>
              ) : (
                <p className="text-red-500 rounded-full px-2 py-1">No Record</p>
              )}
            </div>
          </div>
        ))}        
      </div>    
    </div>
  );
};

export default UserAppointment;
