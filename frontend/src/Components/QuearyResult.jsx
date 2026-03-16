import React, { useState } from 'react';
import { ArrowLeft, Download, Printer, AlertCircle, Check, X } from 'lucide-react';

const QuearyResult = ({ appointment, queryData, queryText, onBack }) => {
  const { test_data = [], query_params = {}, summary = {} } = queryData || {};
  const [expandedRows, setExpandedRows] = useState([]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const toggleRow = (appointmentId) => {
    setExpandedRows(prev => 
      prev.includes(appointmentId) 
        ? prev.filter(id => id !== appointmentId)
        : [...prev, appointmentId]
    );
  };

  const getParameterStatus = (param) => {
    const value = parseFloat(param.value);
    const refRange = param.reference_range;
    
    if (!refRange || !value) return { color: 'text-gray-700', icon: null, label: 'Normal' };
    
    const rangeMatch = refRange.match(/(\d+\.?\d*)\s*[-–]\s*(\d+\.?\d*)/);
    if (!rangeMatch) return { color: 'text-gray-700', icon: null, label: 'Normal' };
    
    const [, lowStr, highStr] = rangeMatch;
    const low = parseFloat(lowStr);
    const high = parseFloat(highStr);
    
    if (value < low) {
      return { color: 'text-red-600', icon: <X size={16} />, label: 'Low' };
    } else if (value > high) {
      return { color: 'text-yellow-600', icon: <AlertCircle size={16} />, label: 'High' };
    } else {
      return { color: 'text-green-600', icon: <Check size={16} />, label: 'Normal' };
    }
  };

  const exportToJSON = () => {
    const dataStr = JSON.stringify(queryData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const fileName = `query-result-${appointment.id}-${Date.now()}.json`;
    
    const link = document.createElement('a');
    link.setAttribute('href', dataUri);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full max-w-6xl mx-auto bg-white rounded-2xl shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Query Results</h1>
            <div className="flex items-center gap-4 mt-1">
              <span className="text-gray-600">Patient: {appointment.patient_name}</span>
              <span className="text-gray-600">Appointment ID: {appointment.id}</span>
            </div>
          </div>
        </div>
        <span className="bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2">
          <Check size={16} />
          Query Executed
        </span>
      </div>

      {/* Query Summary */}
      <div className="mb-8 bg-blue-50 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Query Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-2">Original Query:</p>
            <p className="text-gray-800 bg-white p-3 rounded-lg border">{queryText}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {query_params.test_name && (
              <div className="bg-white p-3 rounded-lg border">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Test Type</p>
                <p className="font-medium mt-1">{query_params.test_name}</p>
              </div>
            )}
            
            {query_params.parameter_name && (
              <div className="bg-white p-3 rounded-lg border">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Parameter</p>
                <p className="font-medium mt-1">{query_params.parameter_name}</p>
              </div>
            )}
            
            {query_params.time_period && (
              <div className="bg-white p-3 rounded-lg border">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Time Period</p>
                <p className="font-medium mt-1 capitalize">{query_params.time_period}</p>
              </div>
            )}
            
            {summary.total_appointments && (
              <div className="bg-white p-3 rounded-lg border">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Results</p>
                <p className="font-medium mt-1">{summary.total_appointments} appointments</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results Table */}
      {test_data.length > 0 ? (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Test Results</h3>
            <span className="text-sm text-gray-600">
              Found {test_data.length} appointment(s)
            </span>
          </div>

          <div className="space-y-4">
            {test_data.map((appt) => (
              <div key={appt.appointment_id} className="border rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleRow(appt.appointment_id)}
                  className="w-full p-4 bg-gray-50 hover:bg-gray-100 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-lg font-medium text-gray-900">
                      Appointment #{appt.appointment_id}
                    </div>
                    <div className="text-gray-600">
                      {formatDate(appt.appointment_date)}
                    </div>
                  </div>
                  <div className="text-gray-500">
                    {expandedRows.includes(appt.appointment_id) ? '▲' : '▼'}
                  </div>
                </button>

                {expandedRows.includes(appt.appointment_id) && (
                  <div className="p-4 bg-white">
                    <div className="mb-3">
                      <h4 className="font-medium text-gray-700 mb-2">{appt.test_name}</h4>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {appt.parameters.map((param, idx) => {
                        const status = getParameterStatus(param);
                        return (
                          <div key={idx} className="border rounded-lg p-4">
                            <div className="flex justify-between items-start mb-2">
                              <span className="font-medium text-gray-800">
                                {param.parameter_name}
                              </span>
                              <div className={`flex items-center gap-1 ${status.color}`}>
                                {status.icon}
                                <span className="text-sm">{status.label}</span>
                              </div>
                            </div>
                            
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Value:</span>
                                <span className="font-medium">
                                  {param.value} {param.unit || ''}
                                </span>
                              </div>
                              
                              {param.reference_range && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Reference:</span>
                                  <span className="text-gray-700">
                                    {param.reference_range}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-xl mb-8">
          <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Test Data Found</h3>
          <p className="text-gray-600 max-w-md mx-auto">
            No test results found matching your query criteria. Please try a different search.
          </p>
        </div>
      )}

      {/* Export Options */}
      <div className="flex justify-between items-center pt-6 border-t">
        <div className="text-sm text-gray-600">
          Generated on {new Date().toLocaleDateString()}
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center gap-2"
          >
            <Printer size={18} />
            Print
          </button>
          
          <button
            onClick={exportToJSON}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Download size={18} />
            Export JSON
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuearyResult;