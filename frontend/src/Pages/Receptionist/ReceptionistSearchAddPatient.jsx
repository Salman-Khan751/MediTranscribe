import React, { useState, useContext, useEffect } from "react";
import { Search } from "lucide-react";
import { AppContext } from "../../context/AppContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast"; 

const ReceptionistSearchAddPatient = () => {
  const { API_BASE } = useContext(AppContext);
  const [search, setSearch] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const fetchAppointments = async () => {
    try {
      const res = await axios.get(`${API_BASE}/user/patient/all`);
      setAppointments(res.data);       
    } catch (err) {
      console.error("Error fetching appointments:", err);
      setError("Failed to load appointments.");
      toast.error("Failed to load patients"); 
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

  //  Search by Name
  const filteredAppointments = appointments.filter(
    (item) => item.name.toLowerCase().includes(search.toLowerCase())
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
            placeholder="Search Patient by Name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <p className="mb-3 text-lg font-medium">Patients List</p>

      <div className="bg-white rounded shadow-primary text-sm max-h-[80vh] min-h-[60vh] overflow-y-scroll">
        {/* Table header */}
        <div className="hidden sm:grid grid-cols-[1fr_4fr_2fr_1fr_1fr] py-3 px-6 border-b font-medium text-gray-700">
          <p>#</p>
          <p>Patient</p>
          <p>Age</p>
          <p>Gender</p>
        </div>

        {/* If no results */}
        {filteredAppointments.length === 0 ? (
          <p className="text-center py-6 text-gray-500">No record found</p>
        ) : (
          filteredAppointments.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-wrap justify-between max-sm:gap-2 sm:grid sm:grid-cols-[1fr_4fr_2fr_1fr_1fr] items-center text-gray-600 py-3 px-6 hover:bg-[#f2f3ff] cursor-pointer"
              onClick={() =>
                navigate("/add ", { state: { patient: item } }) // send patient data
              }
            >
              <p className="max-sm:hidden">{index + 1}</p>

              {/* Patient */}
              <div className="flex items-center gap-2">
                <img
                  className="w-8 h-8 rounded-full"
                  src={item.picture_path}
                  alt={item.name}
                />
                <p>{item.name}</p>
              </div>

              <p className="max-sm:hidden">{item.age}</p>
              <p className="text-gray-400">{item.gender}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReceptionistSearchAddPatient;
