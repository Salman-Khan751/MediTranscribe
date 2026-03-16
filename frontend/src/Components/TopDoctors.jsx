import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import axios from "axios";

const TopDoctors = () => {
  const { API_BASE } = useContext(AppContext);
  const [docData, setDocData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const fetchDoctors = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/doctor/all`);
      setDocData(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching doctors:", err);
      setError("Failed to load doctors.");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, [API_BASE]);

  if (loading) {
    return <p>Loading doctors...</p>;
  }

  if (error) {
    return <p style={{ color: "red" }}>{error}</p>;
  }

  return (
    <div className="flex flex-col items-center gap-4 my-16 text-gray-900 md:mx-10">
      <h1 className="text-3xl font-medium">Top Doctors</h1>
      <p className="sm:w-1/2 text-center text-sm">
        Simply browse through our extensive list of trusted doctors.
      </p>

      <div className="w-full grid grid-cols-auto gap-4 pt-5 gap-y-6 px-3 sm:px-0">
        {docData.slice(0, 6).map((item) => (
          <div
            key={item.id}
            // onClick={() => { navigate(`/appointment/${item._id}`); scrollTo(0, 0) }}
            className="border border-blue-200 rounded-xl overflow-hidden cursor-pointer hover:translate-y-[-10px] transition-all duration-500"
          >
            <img
              className="bg-blue-50"
              src={item.doctor_picture_path}
              alt=""
            />
            <div className="p-4">
              <div className="flex items-center gap-2 text-sm text-center text-green-500">
                <p className="w-2 h-2 bg-green-500 rounded-full"></p>
                <p>Available</p>
              </div>
              <p className="text-gray-900 text-lg font-medium">
                {item.doctor_name}
              </p>
              <p className="text-gray-900 text-sm">
                {item.doctor_specialization}
              </p>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => {
          navigate("/doctors");
          scrollTo(0, 0);
        }}
        className="bg-blue-50 text-gray-600 px-12 py-3 rounded-full mt-10"
      >
        more
      </button>
    </div>
  );
};

export default TopDoctors;
