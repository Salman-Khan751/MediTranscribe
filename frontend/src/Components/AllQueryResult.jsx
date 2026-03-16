import React, { useState } from 'react';
import { ArrowLeft, Download, Printer, AlertCircle, Pill, FileText, Stethoscope, Clipboard, Activity, History } from 'lucide-react';

const AllQueryResult = ({ appointment, queryData, queryText, onBack }) => {
  const { query_results = [], query_params = {}, summary = {} } = queryData || {};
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

  const formatTime = (timeString) => {
    if (!timeString) return '';
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const toggleRow = (appointmentId) => {
    setExpandedRows(prev => 
      prev.includes(appointmentId) 
        ? prev.filter(id => id !== appointmentId)
        : [...prev, appointmentId]
    );
  };

  const getFieldIcon = (field) => {
    switch(field) {
      case 'prescription':
        return <Pill size={20} className="text-blue-600" />;
      case 'recommended_test':
        return <Activity size={20} className="text-green-600" />;
      case 'diagnostics':
        return <Stethoscope size={20} className="text-red-600" />;
      case 'clinical_notes':
        return <Clipboard size={20} className="text-purple-600" />;
      case 'cpt':
        return <FileText size={20} className="text-orange-600" />;
      case 'history':
        return <History size={20} className="text-gray-600" />;
      default:
        return <FileText size={20} className="text-gray-600" />;
    }
  };

  const getFieldTitle = (field) => {
    switch(field) {
      case 'prescription': return 'Medications';
      case 'recommended_test': return 'Recommended Tests';
      case 'diagnostics': return 'Diagnostics';
      case 'clinical_notes': return 'Clinical Notes';
      case 'cpt': return 'CPT Codes';
      case 'history': return 'Medical History';
      default: return field.replace('_', ' ').toUpperCase();
    }
  };

  const renderPrescriptionData = (data) => {
    return (
      <div className="space-y-3">
        {data.prescriptions && data.prescriptions.map((med, idx) => (
          <div key={idx} className="border rounded-lg p-4 bg-blue-50">
            <div className="flex justify-between items-start mb-2">
              <h5 className="font-bold text-lg text-blue-800">{med.med}</h5>
              <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                #{idx + 1}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {med.strength && (
                <div>
                  <span className="text-gray-600 text-sm">Strength:</span>
                  <p className="font-medium">{med.strength}</p>
                </div>
              )}
              
              {med.frequency && (
                <div>
                  <span className="text-gray-600 text-sm">Frequency:</span>
                  <p className="font-medium">{med.frequency}</p>
                </div>
              )}
              
              {med.dosage_instructions && (
                <div className="col-span-2">
                  <span className="text-gray-600 text-sm">Instructions:</span>
                  <p className="font-medium">{med.dosage_instructions}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderTranscriptionData = (result) => {
    return (
      <div className="space-y-3">
        {result.data && result.data.map((item, idx) => (
          <div key={idx} className="border rounded-lg p-4 bg-gray-50">
            <div className="flex items-center gap-2 mb-3">
              {getFieldIcon(result.field)}
              <span className="font-bold text-gray-800">{getFieldTitle(result.field)}</span>
            </div>
            
            <div className="whitespace-pre-wrap bg-white p-3 rounded border text-gray-700">
              {item[result.field] || 'No data available'}
            </div>
          </div>
        ))}
      </div>
    );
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
          {getFieldIcon(query_params.type || query_params.data_field)}
          {query_params.type === 'prescription' ? 'Medications' : getFieldTitle(query_params.data_field)}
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
            <div className="bg-white p-3 rounded-lg border">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Query Type</p>
              <p className="font-medium mt-1 flex items-center gap-2">
                {getFieldIcon(query_params.type === 'prescription' ? 'prescription' : query_params.data_field)}
                {query_params.type === 'prescription' ? 'Medications' : getFieldTitle(query_params.data_field)}
              </p>
            </div>
            
            <div className="bg-white p-3 rounded-lg border">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Appointments</p>
              <p className="font-medium mt-1">
                {summary.returned_appointments || 0} of {summary.requested_appointments || 0}
              </p>
            </div>
            
            <div className="bg-white p-3 rounded-lg border">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Query Date</p>
              <p className="font-medium mt-1">{new Date().toLocaleDateString()}</p>
            </div>
            
            <div className="bg-white p-3 rounded-lg border">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Status</p>
              <p className="font-medium mt-1 text-green-600">Completed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Results Section */}
      {query_results.length > 0 ? (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Query Results</h3>
            <span className="text-sm text-gray-600">
              Found {query_results.length} appointment(s) with data
            </span>
          </div>

          <div className="space-y-4">
            {query_results.map((result, index) => (
              <div key={result.appointment_id} className="border rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleRow(result.appointment_id)}
                  className="w-full p-4 bg-gray-50 hover:bg-gray-100 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3">
                      <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                        #{index + 1}
                      </span>
                      <div className="text-lg font-medium text-gray-900">
                        Appointment #{result.appointment_id}
                      </div>
                    </div>
                    <div className="text-gray-600">
                      {formatDate(result.appointment_date)} at {formatTime(result.appointment_time)}
                    </div>
                  </div>
                  <div className="text-gray-500 flex items-center gap-2">
                    <span className="text-sm">
                      {result.type === 'prescription' 
                        ? `${result.data.count} medications` 
                        : getFieldTitle(result.field)}
                    </span>
                    <span className="ml-2">
                      {expandedRows.includes(result.appointment_id) ? '▲' : '▼'}
                    </span>
                  </div>
                </button>

                {expandedRows.includes(result.appointment_id) && (
                  <div className="p-6 bg-white">
                    <div className="mb-4">
                      <h4 className="font-bold text-gray-800 text-lg mb-2 flex items-center gap-2">
                        {result.type === 'prescription' 
                          ? 'Prescribed Medications'
                          : getFieldTitle(result.field)}
                      </h4>
                    </div>
                    
                    {result.type === 'prescription' 
                      ? renderPrescriptionData(result.data)
                      : renderTranscriptionData(result)
                    }
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-xl mb-8">
          <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Found</h3>
          <p className="text-gray-600 max-w-md mx-auto">
            No {query_params.type === 'prescription' ? 'medication' : query_params.data_field} data found matching your query criteria.
          </p>
        </div>
      )}

      {/* Summary Stats */}
      {query_results.length > 0 && (
        <div className="mb-8 bg-gray-50 rounded-xl p-6">
          <h4 className="font-semibold text-gray-800 mb-4">Summary Statistics</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-lg border">
              <p className="text-sm text-gray-500">Total Appointments</p>
              <p className="text-2xl font-bold text-blue-600">{query_results.length}</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg border">
              <p className="text-sm text-gray-500">Query Type</p>
              <p className="text-lg font-medium text-gray-800">
                {query_params.type === 'prescription' ? 'Medications' : getFieldTitle(query_params.data_field)}
              </p>
            </div>
            
            <div className="bg-white p-4 rounded-lg border">
              <p className="text-sm text-gray-500">Requested</p>
              <p className="text-2xl font-bold text-green-600">{summary.requested_appointments || 0}</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg border">
              <p className="text-sm text-gray-500">Found</p>
              <p className="text-2xl font-bold text-purple-600">{summary.returned_appointments || 0}</p>
            </div>
          </div>
        </div>
      )}

      {/* Export Options */}
      <div className="flex justify-between items-center pt-6 border-t">
        <div className="text-sm text-gray-600">
          Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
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

export default AllQueryResult;                              