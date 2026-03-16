import React, { useState, useContext, useEffect } from "react";
import { assets } from "../assets/assets";
import { AppContext } from "../context/AppContext";
import TestDetails from "./TestDetails";
import axios from "axios";
import { Search } from "lucide-react";

const LabTestList = ({ appointment: App, onBack }) => {
    const { API_BASE } = useContext(AppContext);
    const [search, setSearch] = useState("");
    const [selectedTest, setSelectedTest] = useState(null);
    const [test, setTest] = useState([]);
    const [data, setData] = useState()
    useEffect(() => {
        axios
            .get(`${API_BASE}/api/patient/test/${App.patient_id}`)
            .then((res) => setTest(res.data))
            .catch((err) => console.error("Failed to fetch history:", err));
    }, [API_BASE, App.patient_id]);


    // Save selected test to localStorage
    useEffect(() => {
        if (selectedTest) {
            localStorage.setItem(
                "selectedTest",
                JSON.stringify(selectedTest)
            );
        }
    }, [selectedTest]);



    const handleBack = () => {
        setSelectedTest(null);
        localStorage.removeItem("selectedTest");
    };

    if (selectedTest) {
        return (
            <TestDetails
                appointment={selectedTest}
                onBack={handleBack}
            />
        );
    }

    //  Search by Name
    const filteredtest = test.filter(
        (item) => 
        item.test_name.toLowerCase().includes(search.toLowerCase()) ||
        item.date.includes(search)
    );

    return (
        <div className="px-6 py-4 space-y-6">
            {/* Page Title */}
            <h2 className="text-2xl text-gray-500 font-semibold mt-0 mb-2">
                Patient Lab Test List
            </h2>

            {/*  Search bar */}
            <div className="flex justify-center m-[0px_200px_5px_200px] h-14 bg-white">
                <div className="w-[550px] border rounded-3xl flex items-center px-3">
                    <Search className="text-[#9d9b9b]" />
                    <input
                        className="flex-1 ml-2 outline-none"
                        type="text"
                        placeholder="Search by Test Name / Date"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>


            {/* Card */}
            <div className="bg-white rounded-2xl shadow-md overflow-hidden max-w-6xl border border-gray-100">
                {/* Header */}
                <div className="flex items-center gap-3 px-6 py-4 border-b bg-gray-50">
                    <img src={assets.list_icon} alt="list" className="w-6 h-6" />
                    <p className="text-xl font-semibold text-gray-800">Lab Test List</p>
                </div>

                {/* Table header */}
                <div
                    className="hidden sm:grid grid-cols-[0.5fr_2.5fr_2.5fr] py-3 
          px-6 border-b font-semibold text-gray-600 bg-[#f2f3ff]"
                >
                    <p>#</p>
                    <p>Name</p>
                    <p>Date</p>
                </div>

                {/* Table body */}
                <div className="max-h-[40vh] overflow-y-auto divide-y">
                    {
                        filteredtest.length === 0 ? (
                            <p className="text-center py-6 text-gray-500">No record found</p>
                        ) : (filteredtest.map((item, index) => (
                            <div
                                key={index}
                                onClick={() => setSelectedTest(item)}
                                className="sm:grid grid-cols-[0.5fr_3fr_3.3fr] items-center gap-4 py-4 px-6 cursor-pointer transition 
              hover:bg-[#f2f3ff]"
                            >
                                <p className="max-sm:hidden text-gray-500">{index + 1}</p>
                                <p className="text-gray-800 font-medium">{item.test_name}</p>
                                <p className="text-gray-800 font-medium">{item.date}</p>
                            </div>
                        )))}
                </div>
            </div>
            <button
                onClick={onBack}
                className="px-2 py-2 bg-gradient-to-r from-teal-700 to-emerald-600 text-white font-sm text-lg rounded-md shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
            >
                ← Back
            </button>
        </div>
    );
};

export default LabTestList;
