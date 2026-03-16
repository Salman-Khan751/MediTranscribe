import React, { useEffect, useState, useContext } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../../context/AppContext";
import { toast } from "react-hot-toast";

const ShowTest = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { API_BASE } = useContext(AppContext);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedParams, setSelectedParams] = useState({});
  const [comparisonType, setComparisonType] = useState("test_name");

  useEffect(() => {
    const ids = searchParams.get("ids");
    if (!ids) {
      toast.error("No appointment IDs provided");
      return;
    }

    const fetchComparison = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/api/test/appointment`, {
          params: { ids }
        });
        setData(res.data);
        toast.success("Test data loaded successfully");
      } catch (err) {
        console.error(err);
        toast.error("Failed to load test data");
      } finally {
        setLoading(false);
      }
    };

    fetchComparison();
  }, [searchParams, API_BASE]);

  const handleParamSelect = (paramName, appointmentId) => {
    setSelectedParams(prev => {
      const newSelected = { ...prev };
      if (newSelected[appointmentId] === paramName) {
        delete newSelected[appointmentId];
      } else {
        newSelected[appointmentId] = paramName;
      }
      return newSelected;
    });
  };

  const handleCompareParameters = () => {
    const ids = searchParams.get("ids");
    const params = Object.values(selectedParams).filter(Boolean);
    
    if (params.length === 0) {
      toast.error("Please select at least one parameter to compare");
      return;
    }

    navigate(`/test-similarity?ids=${ids}&params=${params.join(",")}`);
  };

  const handleSelectAll = (appointmentId, testParameters) => {
    setSelectedParams(prev => {
      const newSelected = { ...prev };
      
      // If all parameters are already selected, deselect all
      const allSelected = testParameters.every(
        param => newSelected[appointmentId] === param.parameter_name
      );
      
      if (allSelected) {
        delete newSelected[appointmentId];
      } else {
        // Select the first parameter
        if (testParameters.length > 0) {
          newSelected[appointmentId] = testParameters[0].parameter_name;
        }
      }
      
      return newSelected;
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!data || !data.tests || data.tests.length === 0) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-600 mb-2">
            No test data found
          </h2>
          <p className="text-gray-500">
            Please provide valid appointment IDs
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Test Analysis Dashboard</h1>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">View Mode:</span>
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setComparisonType("test_name")}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  comparisonType === "test_name"
                    ? "bg-white shadow-sm text-blue-600"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                By Test
              </button>
              <button
                onClick={() => setComparisonType("parameter")}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  comparisonType === "parameter"
                    ? "bg-white shadow-sm text-blue-600"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                By Parameter
              </button>
            </div>
          </div>
          
          {Object.keys(selectedParams).length > 0 && (
            <button
              onClick={handleCompareParameters}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center space-x-2"
            >
              <span>Compare Selected Parameters</span>
              <span className="bg-blue-500 text-xs rounded-full px-2 py-1">
                {Object.keys(selectedParams).length}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Card */}
      <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between">
          <div>
            <h3 className="font-semibold text-blue-800 mb-1">Analysis Summary</h3>
            <p className="text-blue-900">
              <span className="font-medium">Appointments:</span>{" "}
              {data.appointments.map(id => `#${id}`).join(", ")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-blue-900">
              <span className="font-medium">Total Tests:</span> {data.tests.length}
            </p>
            {Object.keys(selectedParams).length > 0 && (
              <p className="text-blue-900 mt-1">
                <span className="font-medium">Selected:</span>{" "}
                {Object.keys(selectedParams).length} parameter(s)
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      {comparisonType === "test_name" ? (
        // Test-wise View
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.tests.map((test, index) => (
            <div key={index} className="border border-gray-200 rounded-xl shadow-sm overflow-hidden bg-white hover:shadow-md transition-shadow">
              {/* Test Header */}
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-4 border-b">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-lg text-gray-800">{test.test_name}</h3>
                    <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                        Pat: {test.patient_id}
                      </span>
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 005 10a6 6 0 0112 0c0 .459-.031.907-.086 1.333A5 5 0 0010 11z" clipRule="evenodd" />
                        </svg>
                        Rec: {test.receptionist_id}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleSelectAll(test.appointment_id, test.parameters)}
                    className={`text-sm px-3 py-1 rounded-md ${
                      selectedParams[test.appointment_id] 
                        ? "bg-blue-100 text-blue-700 border border-blue-300"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {selectedParams[test.appointment_id] ? "Selected" : "Select"}
                  </button>
                </div>
              </div>

              {/* Parameters Table */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Parameter
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Value
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Unit
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Select
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {test.parameters.map((param, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-900">{param.parameter_name}</div>
                          {param.reference_range && (
                            <div className="text-xs text-gray-500">Ref: {param.reference_range}</div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-sm font-semibold ${
                            param.value ? "text-gray-900" : "text-gray-400"
                          }`}>
                            {param.value || "-"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-600">{param.unit || "-"}</span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleParamSelect(param.parameter_name, test.appointment_id)}
                            className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${
                              selectedParams[test.appointment_id] === param.parameter_name
                                ? "bg-blue-500 text-white shadow-sm"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            }`}
                          >
                            {selectedParams[test.appointment_id] === param.parameter_name 
                              ? "✓ Selected" 
                              : "Select"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="bg-gray-50 px-5 py-3 border-t">
                <div className="text-xs text-gray-500">
                  Appointment #{test.appointment_id} • {test.parameters.length} parameters
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        // Parameter-wise View
        <div className="overflow-hidden border border-gray-200 rounded-xl shadow-sm bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Parameter
                  </th>
                  {data.appointments.map((id, idx) => (
                    <th key={id} className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      <div className="flex items-center space-x-2">
                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                          App {idx + 1}
                        </span>
                        <span className="text-gray-600">(ID: {id})</span>
                      </div>
                    </th>
                  ))}
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Match Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {data.rows.map((row, rowIndex) => (
                  <tr 
                    key={rowIndex} 
                    className={`hover:bg-gray-50 ${
                      row.match ? "bg-green-50 hover:bg-green-100" : ""
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-gray-900">{row.parameter_name}</div>
                    </td>
                    
                    {data.appointments.map(appId => (
                      <td key={appId} className="px-6 py-4">
                        {row.apps[appId] ? (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="text-lg font-bold text-gray-900">
                                  {row.apps[appId].value || "-"}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {row.apps[appId].unit} 
                                  {row.apps[appId].reference_range && 
                                    ` (${row.apps[appId].reference_range})`}
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() => handleParamSelect(row.parameter_name, appId)}
                              className={`w-full text-sm px-3 py-1.5 rounded-md font-medium ${
                                selectedParams[appId] === row.parameter_name
                                  ? "bg-blue-500 text-white"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                              }`}
                            >
                              {selectedParams[appId] === row.parameter_name 
                                ? "✓ Selected" 
                                : "Select Parameter"}
                            </button>
                          </div>
                        ) : (
                          <div className="text-center">
                            <span className="text-gray-400 italic text-sm">Not Available</span>
                          </div>
                        )}
                      </td>
                    ))}
                    
                    <td className="px-6 py-4">
                      {row.match ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Match
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Unique
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Table Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <div className="text-sm text-gray-600">
              Showing {data.rows.length} parameters across {data.appointments.length} appointments
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button for Comparison */}
      {Object.keys(selectedParams).length > 0 && (
        <div className="fixed bottom-6 right-6">
          <button
            onClick={handleCompareParameters}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 font-medium flex items-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span>Compare Selected ({Object.keys(selectedParams).length})</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default ShowTest;