import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import axios from "axios";

const Doctor = () => {
  const { API_BASE } = useContext(AppContext);
  const [speciality, setSpeciality] = useState([]);
  const [filterDoc, setFilterDoc] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [allDoctors, setAllDoctors] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const navigate = useNavigate();

  // Fetch specialization list
  const fetchSpecialization = async () => {
    try {
      const res = await axios.get(`${API_BASE}/specialization/menu`);

      // Ensure unique categories
      const uniqueCategories = res.data.filter(
        (item, index, self) =>
          index === self.findIndex((cat) => cat.specialization === item.specialization)
      );

      setSpeciality(uniqueCategories);
    } catch (err) {
      console.error("Error fetching specialization:", err);
      setError("Failed to load specialization.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch doctors
  const fetchDoctors = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/doctor/all`);
      setAllDoctors(res.data);
      setFilterDoc(res.data);
    } catch (err) {
      console.error("Error fetching doctors:", err);
    }
  };

  useEffect(() => {
    fetchSpecialization();
    fetchDoctors();
  }, []);

  // Filter doctors (with toggle)
  const applyFilter = (category) => {
    if (selectedCategory === category) {
      setSelectedCategory(null);
      setFilterDoc(allDoctors);
    } else {
      setSelectedCategory(category);
      if (category) {
        setFilterDoc(allDoctors.filter((doc) => doc.doctor_specialization === category));
      } else {
        setFilterDoc(allDoctors);
      }
    }
  };

  useEffect(() => {
    if (allDoctors.length) {
      applyFilter(selectedCategory);
    }
  }, [allDoctors]);

  if (loading) return <p>Loading pending appointments...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div className="px-4 sm:px-8 py-6 bg-gray-50 min-h-screen">
      <p className="text-gray-600 text-lg mb-4">
        Browse through our specialists and find the right doctor for you.
      </p>

      <div className="flex flex-col sm:flex-row items-start gap-6">
        {/* Mobile Filter Button */}
        <button
          className={`py-2 px-4 border rounded-lg text-sm font-medium transition-all sm:hidden ${
            showFilter ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-700'
          }`}
          onClick={() => setShowFilter((prev) => !prev)}
        >
          {showFilter ? 'Hide Filters' : 'Show Filters'}
        </button>

        {/* Filter Categories */}
        <div
          className={`flex-col gap-3 text-sm transition-all duration-300 max-h-[300px] overflow-y-auto pr-2  ${
            showFilter ? 'flex' : 'hidden sm:flex'
          }`}
        >
          {speciality.map((cat, index) => (
            <p
              key={index}
              onClick={() => applyFilter(cat.specialization)}
              className={`w-[94vw] sm:w-auto pl-4 py-2 pr-12 border rounded-lg cursor-pointer font-medium transition-all duration-300 hover:shadow-md hover:-translate-y-1
              ${
                selectedCategory === cat.specialization
                  ? 'bg-blue-100 text-blue-800 border-blue-300'
                  : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              {cat.specialization}
            </p>
          ))}
        </div>

        {/* Doctor Cards */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 max-h-[800px] overflow-y-auto">
          {filterDoc.length > 0 ? (
            filterDoc.map((item) => (
              <div
                onClick={() => navigate(`/appointment/${item.id}`)}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300"
                key={item.id}
              >
                <img
                  className="w-full object-cover bg-blue-50"
                  src={item.doctor_picture_path}
                  alt={item.doctor_name}
                />
                <div className="p-4">
                  <div className="flex items-center gap-2 text-green-600 text-sm mb-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span>Available</span>
                  </div>
                  <p className="text-gray-900 text-lg font-semibold">{item.doctor_name}</p>
                  <p className="text-gray-500 text-sm">{item.doctor_specialization}</p>                  
                </div>
              </div>
            ))
          ) : (
            <p className="col-span-full text-gray-500 text-center py-6">
              No doctors available for this category.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Doctor;

