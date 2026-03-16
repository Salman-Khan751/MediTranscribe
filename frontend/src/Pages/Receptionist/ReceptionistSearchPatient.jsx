import React, { useState, useContext, useEffect } from "react";
import { AppContext } from "../../context/AppContext";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const ReceptionistSearchPatient = () => {
  const { API_BASE } = useContext(AppContext);
  const [search, setSearch] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();


  const fetchAppointments = async () => {
    try {
      const res = await axios.get(`${API_BASE}/appointment/completed`);
      setAppointments(res.data);
    } catch (err) {
      console.error("Error fetching appointments:", err);
      setError("Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchAppointments();
  }, [API_BASE]);

  // if (loading) return <p>Loading pending appointments...</p>;
  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 ">
         <div className="py-4"><p>Loading pending appointments...</p></div>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  if (error) return <p style={{ color: "red" }}>{error}</p>;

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

      <p className="mb-3 text-lg font-medium">Recent Patients List</p>

      <div className="bg-white rounded shadow-primary text-sm max-h-[80vh] min-h-[60vh] overflow-y-scroll">
        {/* Table header */}
        <div className="hidden sm:grid grid-cols-[0.5fr_3fr_1fr_3fr_3fr_1fr_1fr] py-3 px-6 border-b font-medium text-gray-700">
          <p>#</p>
          <p>Patient</p>
          <p>Age</p>
          <p>Date & Time</p>
          <p>Doctor</p>
          <p>MR-NO.</p>          
        </div>

        {/*  If no results */}
        {filteredAppointments.length === 0 ? (
          <p className="text-center py-6 text-gray-500">No record found</p>
        ) : (
          filteredAppointments.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-wrap justify-between max-sm:gap-2 sm:grid sm:grid-cols-[0.5fr_3fr_1fr_3fr_3fr_1fr_1fr] items-center text-gray-600 py-3 px-6 hover:bg-[#f2f3ff] cursor-pointer"
              onClick={() =>
                navigate("/addtest", { state: { patient: item } }) //  send patient data
              }
            >
              <p className="max-sm:hidden">{index + 1}</p>

              {/* Patient */}
              <div className="flex items-center gap-2">
                <img className="w-8 h-8 rounded-full" src={item.patient_picture} alt={item.patient_name} />
                <p>{item.patient_name}</p>
              </div>
              <p className="max-sm:hidden">{item.patient_age}</p>
              <p>{item.date} & {item.time}</p>
              {/* Doctor */}
              <div className="flex items-center gap-2">
                <img className="w-8 h-8 rounded-full bg-gray-200" src={item.doctor_picture} alt={item.doctor_name} />
                <p>{item.doctor_name}</p>
              </div>
              <p className="text-gray-400">{item.mr_no}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReceptionistSearchPatient;
