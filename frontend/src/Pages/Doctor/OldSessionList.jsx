import React, { useState, useContext, useEffect } from "react";
import { AppContext } from "../../context/AppContext";
import Prescription from "../../Components/Prescription_doctor";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom"; 
import axios from "axios"; 

const OldSessionList = () => {
  const { API_BASE, userId } = useContext(AppContext); 
  const [search, setSearch] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const navigate = useNavigate();

  // Restore appointment if page refreshed
    useEffect(() => {
      const saved = localStorage.getItem("selectedAppointment");
      if (saved) {
        setSelectedAppointment(JSON.parse(saved));
      }
    }, []);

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


  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const res = await axios.get(`${API_BASE}/appointments/completed/${userId}`);
        setAppointments(res.data);   
      } catch (err) {
        console.error("Error fetching appointments:", err);
        setError("Failed to load appointments.");
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [API_BASE,userId]);

  // if (loading) return <p>Loading Appointments...</p>;
  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 ">
         <div className="py-4"><p>Loading Appointments...</p></div>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  
  if (selectedAppointment) {
    return (
      <Prescription
        appointment={selectedAppointment}
          onBack={handleBack}       
      />
    );
  }

  //  Search by Name or MR-NO
  const filteredAppointments = appointments.filter(
    (item) =>
      item.patient_name.toLowerCase().includes(search.toLowerCase()) ||
      item.mr_no.includes(search.toLowerCase())
  );

  return (
    <div className="w-full max-w-6xl m-5">
      {/*  Search bar */}
      <div className="flex justify-center m-[0px_200px_5px_200px] h-14 bg-white">
        <div className="w-[550px] border rounded-3xl flex items-center px-3">
          <Search className="text-[#9d9b9b]" />
          <input
            className="flex-1 ml-2 outline-none"
            type="text"
            placeholder="Search Patient by MR-NO / Name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <p className="mb-3 text-lg font-medium">Old Patient Session List </p>

      <div className="bg-white rounded shadow-primary text-sm  max-h-[80vh] min-h-[60vh] overflow-y-scroll">
        {/* Table header */}
        <div className="hidden sm:grid grid-cols-[4fr_8fr_8fr_8fr_8fr] py-3 px-6 border-b font-medium text-gray-700">
          <p>#</p>
          <p>Patient</p>
          <p>Age</p>
          <p>Date & Time</p>          
          <p>MR-NO.</p>
        </div>

        {/*  If no results */}
        {filteredAppointments.length === 0 ? (
          <p className="text-center py-6 text-gray-500">No record found</p>
        ) : (
          filteredAppointments.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-wrap justify-between max-sm:gap-2 sm:grid sm:grid-cols-[4fr_8fr_8fr_8fr_8fr] items-center text-gray-600 py-3 px-6 hover:bg-[#f2f3ff] cursor-pointer"
              onClick={() => setSelectedAppointment(item.id)}
            >
              <p className="max-sm:hidden">{index + 1}</p>

              {/* Patient */}
              <div className="flex items-center gap-2">
                <img className="w-8 h-8 rounded-full" src={item.patient_picture} alt={item.patient_name} />
                <p>{item.patient_name}</p>
              </div>

              <p className="max-sm:hidden">{item.patient_age}</p>
              <p>{item.date} & {item.time}</p>
              
              <p className="text-gray-400">{item.mr_no}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default OldSessionList;
