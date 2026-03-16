import React, { useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AppContext } from "../../context/AppContext";
import { specializationIcons } from "../../assets/assets";
import axios from "axios";

const UpdateDetails = () => {
  const { API_BASE } = useContext(AppContext);
  const [allDoctors, setAllDoctors] = useState([]);
  const [filterDoc, setFilterDoc] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [speciality, setSpeciality] = useState([]);
  const [docSlots, setDocSlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);

  const location = useLocation();
  const patientData = location.state?.patient;

  const [formData, setFormData] = useState({
    p_id: "",
    d_id: "",
    mrNo: "",
    time: "",
    date: "",
    status: "pending",
    name: "",
    age: "",
    gender: "",
    doctor: "",
  });


  const generateTimeSlots = (booked = []) => {
    const slots = [];
    let start = new Date(`${formData.date}T10:00:00`);
    let end = new Date(`${formData.date}T21:00:00`);

    while (start < end) {
      const time = start.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });

      slots.push({
        time,
        isBooked: booked.includes(time), // Disable booked slot
      });

      start.setMinutes(start.getMinutes() + 30);
    }

    setDocSlots(slots);
  };




  // Fetch booked slots for selected doctor and date
  useEffect(() => {
    if (formData.d_id && formData.date) {
      axios
        .get(`${API_BASE}/booked-slots?d_id=${formData.d_id}&date=${formData.date}`)
        .then((res) => {
          setBookedSlots(res.data.booked || []);
          generateTimeSlots(res.data.booked);
        })
        .catch((err) => console.error("Error fetching booked slots:", err));
    }
  }, [formData.d_id, formData.date]);




  // Fetch specialization list
  const fetchSpecialization = async () => {
    try {
      const res = await axios.get(`${API_BASE}/specialization`);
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
      const res = await axios.get(`${API_BASE}/doctors`);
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

  // Pre-fill patient form
  useEffect(() => {
    if (patientData) {
      setFormData({
        p_id: patientData.patient_id || "",
        d_id: patientData.doctor_id || "",
        name: patientData.patient_name || "",
        age: patientData.patient_age || "",
        gender: patientData.patient_gender || "",
        mrNo: patientData.mr_no || "",
        date: patientData.date || "",
        time: patientData.time || "",
        doctor: patientData.doctor_name || "",
        status: patientData.status || "pending",
      });
    }
  }, [patientData]);

  // Filter doctors
  const applyFilter = (category = null) => {
    setSelectedCategory(category);
    if (category) {
      setFilterDoc(allDoctors.filter((doc) => doc.specialization === category));
    } else {
      setFilterDoc(allDoctors);
    }
  };

  // Handle doctor select
  const handleDoctorSelect = (doc) => {
    setSelectedDoctor(doc.doctor_name);
    setFormData((prev) => ({
      ...prev,
      doctor: doc.doctor_name,
      d_id: doc.id,
    }));
  };

  // Handle input change
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const formatTime = (t) => {
    if (!t) return "";
    return t.length === 5 ? `${t}:00` : t;
  };

  // Save data
  const handleSave = async (e) => {
    e.preventDefault();

    const payload = {
      p_id: formData.p_id,
      d_id: formData.d_id,
      mrNo: formData.mrNo,
      time: formatTime(formData.time),
      date: formData.date,
      status: formData.status || "pending",
    };

    console.log("Saving to DB:", payload);

    try {
      const res = await axios.post(`${API_BASE}/appointment`, payload);
      console.log("Saved:", res.data);
      alert("Appointment updated successfully!");
      setIsEditing(false);
    } catch (err) {
      console.error("Error saving appointment:", err);
      alert("Error saving data.");
    }
  };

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

  return (
    <div className="w-full max-w-[1200px] mr-5">
      <p className="mb-1 text-lg font-medium">Update Patient</p>
      <div className="bg-white">
        <form onSubmit={handleSave}>
          <p className="mb-1 text-lg font-medium px-4">Patient Info</p>
          <div className="flex flex-wrap gap-1 px-2 mb-3">
            <div>
              <p>Name</p>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2"
                type="text"
                disabled={!isEditing}
              />
            </div>

            <div>
              <p>Age</p>
              <input
                name="age"
                value={formData.age}
                onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2"
                type="text"
                disabled={!isEditing}
              />
            </div>

            <div>
              <p>Gender</p>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2"
                disabled={!isEditing}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <p>MR NO.</p>
              <input
                name="mrNo"
                value={formData.mrNo}
                onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2"
                type="text"
                disabled={!isEditing}
              />
            </div>

            <div>
              <p>Doctor</p>
              <input
                name="doctor"
                value={formData.doctor}
                readOnly
                className="border border-gray-300 rounded px-3 py-2"
                type="text"
                disabled={!isEditing}
              />
            </div>

            <div>
              <p>Time</p>
              <select
                name="time"
                value={formData.time}
                onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2"
                disabled={!isEditing || !formData.date || !formData.d_id}
              >
                <option value="">Select Time</option>
                {docSlots.map((slot, idx) => (
                  <option key={idx} value={slot.time} disabled={slot.isBooked}>
                    {slot.time} {slot.isBooked ? "(Booked)" : ""}
                  </option>
                ))}
              </select>
            </div>


            <div>
              <p>Date</p>
              <input
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-[150px] border border-gray-300 rounded px-3 py-2"
                type="date"
                disabled={!isEditing}
              />
            </div>
          </div>

          {/* Categories */}
          <div>
            <p className="text-lg font-medium px-4">Category</p>
            <div className="flex gap-4 pt-2 px-4 overflow-x-auto max-w-full">
              <div className="flex gap-4 w-max">
                {speciality.map((item, index) => {
                  const Icon = specializationIcons[item.specialization];
                  return (
                    <div
                      key={index}
                      onClick={() => applyFilter(item.specialization)}
                      className={`flex flex-col items-center min-w-[180px] h-20 border rounded-3xl cursor-pointer ${selectedCategory === item.specialization
                        ? "bg-primary text-white"
                        : "bg-[#f2f3ffb4] hover:bg-primary hover:text-white group"
                        }`}
                    >
                      {Icon && (
                        <Icon className="w-10 h-10 mt-2 group-hover:text-white" />
                      )}
                      <p className="mb-2">{item.specialization}</p>
                    </div>
                  );
                })}

                <div
                  onClick={() => applyFilter(null)}
                  className={`flex flex-col items-center min-w-[180px] h-20 border rounded-3xl cursor-pointer ${!selectedCategory
                    ? "bg-primary text-white"
                    : "bg-white hover:bg-primary hover:text-white"
                    }`}
                >
                  <p className="py-6">Show All Doctors</p>
                </div>
              </div>
            </div>
          </div>

          {/* Doctors List */}
          <div>
            <p className="text-lg font-medium px-4 py-3">All Doctors</p>
            <div className="w-full flex gap-6 px-6 overflow-x-auto">
              {filterDoc.length > 0 ? (
                filterDoc.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleDoctorSelect(item)}
                    className={`min-w-[250px] border rounded-xl overflow-hidden cursor-pointer transition-all duration-500 ${selectedDoctor === item.doctor_name
                      ? "border-primary scale-105"
                      : "border-blue-200 hover:translate-y-[-10px]"
                      }`}
                  >
                    <img
                      className="w-full h-52 bg-blue-50"
                      src={item.doctor_path}
                      alt={item.doctor_name}
                    />
                    <div className="p-4">
                      <div className="flex items-center gap-2 text-sm text-green-500">
                        <p className="w-2 h-2 bg-green-500 rounded-full"></p>
                        <p>Available</p>
                      </div>
                      <p className="text-gray-900 text-lg font-medium">
                        {item.doctor_name}
                      </p>
                      <p className="text-gray-900 text-sm">
                        {item.specialization}
                      </p>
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

          {/* Buttons */}
          <div className="flex items-center justify-center px-0 py-6 gap-3">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="px-8 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
            >
              Edit
            </button>

            <button
              type="submit"
              className="px-8 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateDetails;
