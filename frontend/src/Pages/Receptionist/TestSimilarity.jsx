import React, { useState, useContext, useEffect } from "react";
import { Search } from "lucide-react";
import { AppContext } from "../../context/AppContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";

const TestSimilarity = () => {
   const { API_BASE } = useContext(AppContext);
    const [searchPatient, setSearchPatient] = useState("");
    const [searchDoctor, setSearchDoctor] = useState("");
    const [appointmentsPatient, setAppointmentsPatient] = useState([]);
    const [appointmentsDoctor, setAppointmentsDoctor] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();
    const [selectedPatientId, setSelectedPatientId] = useState(null);
    const [selectedDoctorId, setSelectedDoctorId] = useState(null);

    const fetchAppointmentsPatient = async () => {
        try {
            const res = await axios.get(`${API_BASE}/patient/all`);
            setAppointmentsPatient(res.data);
        } catch (err) {
            console.error("Error fetching appointments:", err);
            setError("Failed to load appointments.");
            toast.error("Failed to load patients");
        } finally {
            setLoading(false);
        }
    };

    const fetchAppointmentsDoctor = async () => {
        try {
            const res = await axios.get(`${API_BASE}/Doctor/all`);
            setAppointmentsDoctor(res.data);
        } catch (err) {
            console.error("Error fetching appointments:", err);
            setError("Failed to load appointments.");
            toast.error("Failed to load doctors");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointmentsPatient();
        fetchAppointmentsDoctor();
    }, [API_BASE]);

    const handlePatientSelect = (patientId) => {
        setSelectedPatientId(selectedPatientId === patientId ? null : patientId);
    };

    const handleDoctorSelect = (doctorId) => {
        setSelectedDoctorId(selectedDoctorId === doctorId ? null : doctorId);
    };

    const handleShowAppointment = () => {
        if (!selectedPatientId || !selectedDoctorId) {
            toast.error("Please select both a patient and a doctor");
            return;
        }
        
        // Navigate to RxSimilarity page with patient and doctor IDs
        navigate(`/showtestapp?patientId=${selectedPatientId}&doctorId=${selectedDoctorId}`);
    };

    // if (loading) return <p className="text-center py-10 text-gray-600">Loading appointments...</p>;
    if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 ">
         <div className="py-4"><p>Loading appointments...</p></div>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

    if (error) return <p style={{ color: "red" }}>{error}</p>;

    // Search by Name
    const filteredAppointmentsPatient = appointmentsPatient.filter(
        (item) => item.name.toLowerCase().includes(searchPatient.toLowerCase())
    );

    const filteredAppointmentsDoctor = appointmentsDoctor.filter(
        (item) => item.name.toLowerCase().includes(searchDoctor.toLowerCase())
    );

    return (
        <>
            <div className="w-full flex flex-col lg:flex-row gap-8 max-w-7xl mx-auto p-5">
                {/* Patient side */}
                <div className="flex-1 bg-white rounded-2xl shadow-lg border border-gray-100 max-h-[70vh] min-h-[50vh] overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Patients List</h2>
                        <p className="text-sm text-gray-600">Select one patient from the list</p>
                    </div>
                    
                    {/* Search bar */}
                    <div className="p-4 border-b border-gray-100 bg-gray-50">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                className="w-full pl-12 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all"
                                type="text"
                                placeholder="Search Patient by Name"
                                value={searchPatient}
                                onChange={(e) => setSearchPatient(e.target.value)}
                            />
                        </div>
                    </div>
                    
                    {/* Table header */}
                    <div className="hidden sm:grid grid-cols-[1fr_4fr_2fr] py-4 px-6 border-b bg-gray-50 font-semibold text-gray-700">
                        <p>#</p>
                        <p>Patient Details</p>
                        <p className="text-center">Select</p>
                    </div>

                    {/* Patients list */}
                    <div className="flex-1 overflow-y-auto">
                        {filteredAppointmentsPatient.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full py-10">
                                <div className="text-gray-400 mb-2">
                                    <Search size={48} />
                                </div>
                                <p className="text-gray-500 font-medium">No patients found</p>
                                <p className="text-sm text-gray-400 mt-1">Try a different search term</p>
                            </div>
                        ) : (
                            filteredAppointmentsPatient.map((item, index) => (
                                <div
                                    key={item.id}
                                    className={`flex flex-wrap justify-between max-sm:gap-2 sm:grid sm:grid-cols-[1fr_4fr_2fr] items-center py-4 px-6 border-b border-gray-100 hover:bg-teal-50/50 cursor-pointer transition-colors ${
                                        selectedPatientId === item.id ? 'bg-teal-50 border-l-4 border-l-teal-500' : ''
                                    }`}
                                    onClick={() => handlePatientSelect(item.id)}
                                >
                                    <p className="max-sm:hidden text-gray-500 font-medium">{index + 1}</p>

                                    {/* Patient details */}
                                    <div className="flex items-center gap-3">
                                        <div className="relative">
                                            <img
                                                className="w-12 h-12 rounded-full border-2 border-white shadow-sm"
                                                src={item.picture_path}
                                                alt={item.name}                                                
                                            />
                                            {selectedPatientId === item.id && (
                                                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-teal-500 rounded-full border-2 border-white flex items-center justify-center">
                                                    <div className="w-2 h-2 bg-white rounded-full"></div>
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-800">{item.name}</p>
                                            <p className="text-xs text-gray-500">ID: {item.id}</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-center">
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                            selectedPatientId === item.id 
                                                ? 'border-teal-500 bg-teal-500' 
                                                : 'border-gray-300 hover:border-teal-400'
                                        }`}>
                                            {selectedPatientId === item.id && (
                                                <div className="w-2 h-2 bg-white rounded-full"></div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Doctor Side */}
                <div className="flex-1 bg-white rounded-2xl shadow-lg border border-gray-100 max-h-[70vh] min-h-[50vh] overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Doctors List</h2>
                        <p className="text-sm text-gray-600">Select one doctor from the list</p>
                    </div>
                    
                    {/* Search bar */}
                    <div className="p-4 border-b border-gray-100 bg-gray-50">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                className="w-full pl-12 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                type="text"
                                placeholder="Search Doctor by Name"
                                value={searchDoctor}
                                onChange={(e) => setSearchDoctor(e.target.value)}
                            />
                        </div>
                    </div>
                    
                    {/* Table header */}
                    <div className="hidden sm:grid grid-cols-[1fr_4fr_2fr] py-4 px-6 border-b bg-gray-50 font-semibold text-gray-700">
                        <p>#</p>
                        <p>Doctor Details</p>
                        <p className="text-center">Select</p>
                    </div>

                    {/* Doctors list */}
                    <div className="flex-1 overflow-y-auto">
                        {filteredAppointmentsDoctor.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full py-10">
                                <div className="text-gray-400 mb-2">
                                    <Search size={48} />
                                </div>
                                <p className="text-gray-500 font-medium">No doctors found</p>
                                <p className="text-sm text-gray-400 mt-1">Try a different search term</p>
                            </div>
                        ) : (
                            filteredAppointmentsDoctor.map((item, index) => (
                                <div
                                    key={item.id}
                                    className={`flex flex-wrap justify-between max-sm:gap-2 sm:grid sm:grid-cols-[1fr_4fr_2fr] items-center py-4 px-6 border-b border-gray-100 hover:bg-emerald-50/50 cursor-pointer transition-colors ${
                                        selectedDoctorId === item.id ? 'bg-emerald-50 border-l-4 border-l-emerald-500' : ''
                                    }`}
                                    onClick={() => handleDoctorSelect(item.id)}
                                >
                                    <p className="max-sm:hidden text-gray-500 font-medium">{index + 1}</p>

                                    {/* Doctor details */}
                                    <div className="flex items-center gap-3">
                                        <div className="relative">
                                            <img
                                                className="w-12 h-12 rounded-full border-2 border-white shadow-sm"
                                                src={item.picture_path}
                                                alt={item.name}                                                
                                            />
                                            {selectedDoctorId === item.id && (
                                                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
                                                    <div className="w-2 h-2 bg-white rounded-full"></div>
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-800">{item.name}</p>
                                            <p className="text-xs text-gray-500">ID: {item.id}</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-center">
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                            selectedDoctorId === item.id 
                                                ? 'border-emerald-500 bg-emerald-500' 
                                                : 'border-gray-300 hover:border-emerald-400'
                                        }`}>
                                            {selectedDoctorId === item.id && (
                                                <div className="w-2 h-2 bg-white rounded-full"></div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Action button */}
            <div className="max-w-7xl mx-auto px-5 pb-8">
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
                        <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-800 mb-2">Selected Patient and Doctor</h3>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div className={`p-4 rounded-xl border-2 ${selectedPatientId ? 'border-teal-500 bg-teal-50' : 'border-gray-200'}`}>
                                    <p className="text-sm text-gray-600 mb-1">Patient</p>
                                    <p className="font-medium">
                                        {selectedPatientId 
                                            ? appointmentsPatient.find(p => p.id === selectedPatientId)?.name || `Patient #${selectedPatientId}`
                                            : "Not selected"}
                                    </p>
                                </div>
                                <div className={`p-4 rounded-xl border-2 ${selectedDoctorId ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200'}`}>
                                    <p className="text-sm text-gray-600 mb-1">Doctor</p>
                                    <p className="font-medium">
                                        {selectedDoctorId 
                                            ? appointmentsDoctor.find(d => d.id === selectedDoctorId)?.name || `Doctor #${selectedDoctorId}`
                                            : "Not selected"}
                                    </p>
                                </div>
                            </div>
                        </div>
                        
                        <button
                            onClick={handleShowAppointment}
                            disabled={!selectedPatientId || !selectedDoctorId}
                            className="px-10 py-4 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-bold text-lg rounded-xl shadow-lg hover:from-teal-600 hover:to-emerald-700 hover:shadow-xl hover:scale-[1.02] transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 min-w-[200px] flex items-center justify-center gap-2"
                        >
                            <span>Show Appointment</span>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                            </svg>
                        </button>
                    </div>
                    
                    {(!selectedPatientId || !selectedDoctorId) && (
                        <p className="text-center text-amber-600 mt-4 text-sm">
                            Please select both a patient and a doctor to proceed
                        </p>
                    )}
                </div>
            </div>
        </>  
  )
}

export default TestSimilarity