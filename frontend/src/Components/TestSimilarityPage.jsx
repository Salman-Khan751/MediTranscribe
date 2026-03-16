// import React, { useEffect, useState, useContext } from "react";
// import { useSearchParams, useNavigate } from "react-router-dom";
// import axios from "axios";
// import { AppContext } from "../context/AppContext";
// import { toast } from "react-hot-toast";

// const TestSimilarityPage = () => {
//   const [searchParams] = useSearchParams();
//   const navigate = useNavigate();
//   const { API_BASE } = useContext(AppContext);

//   const [data, setData] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [similarityScore, setSimilarityScore] = useState(null);

//   useEffect(() => {
//     const ids = searchParams.get("ids");
//     const params = searchParams.get("params");

//     if (!ids || !params) {
//       toast.error("Missing appointment IDs or parameters");
//       navigate(-1);
//       return;
//     }

//     const fetchSimilarityAnalysis = async () => {
//       try {
//         setLoading(true);
//         const res = await axios.get(
//           `${API_BASE}/api/test/similarity`,
//           { 
//             params: { 
//               ids, 
//               params 
//             } 
//           }
//         );
//         setData(res.data);
//         calculateSimilarityScore(res.data);
//         toast.success("Similarity analysis completed");
//       } catch (err) {
//         console.error(err);
//         toast.error("Failed to analyze similarity");
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchSimilarityAnalysis();
//   }, [searchParams, API_BASE, navigate]);

//   const calculateSimilarityScore = (analysisData) => {
//     if (!analysisData.comparisons || analysisData.comparisons.length === 0) {
//       setSimilarityScore(null);
//       return;
//     }

//     const totalParams = analysisData.comparisons.length;
//     const matchingParams = analysisData.comparisons.filter(
//       comp => comp.status === "match"
//     ).length;

//     const score = Math.round((matchingParams / totalParams) * 100);
//     setSimilarityScore(score);
//   };

//   const handleBack = () => {
//     navigate(-1);
//   };

//   const handleNewAnalysis = () => {
//     navigate("/show-test");
//   };

//   if (loading) {
//     return (
//       <div className="flex justify-center items-center h-64">
//         <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
//       </div>
//     );
//   }

//   if (!data) return null;

//   return (
//     <div className="p-6">
//       <div className="mb-6">
//         <button
//           onClick={handleBack}
//           className="text-blue-600 hover:text-blue-800 mb-4 flex items-center"
//         >
//           ← Back to Analysis
//         </button>
        
//         <div className="flex justify-between items-center">
//           <h1 className="text-2xl font-bold">Test Parameter Similarity Analysis</h1>
//           <button
//             onClick={handleNewAnalysis}
//             className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg"
//           >
//             New Analysis
//           </button>
//         </div>
//       </div>

//       {/* Summary Card */}
//       <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
//         <div className="flex flex-wrap gap-6">
//           <div>
//             <h3 className="font-semibold text-blue-800">Appointments</h3>
//             <p className="text-blue-900">
//               {data.appointments.map(id => `App ${id}`).join(", ")}
//             </p>
//           </div>
//           <div>
//             <h3 className="font-semibold text-blue-800">Parameters Analyzed</h3>
//             <p className="text-blue-900">{data.parameters.join(", ")}</p>
//           </div>
//           {similarityScore !== null && (
//             <div className="ml-auto">
//               <h3 className="font-semibold text-blue-800">Similarity Score</h3>
//               <div className="flex items-center">
//                 <div className="relative w-32 h-32">
//                   <svg className="w-full h-full" viewBox="0 0 36 36">
//                     <path
//                       d="M18 2.0845
//                         a 15.9155 15.9155 0 0 1 0 31.831
//                         a 15.9155 15.9155 0 0 1 0 -31.831"
//                       fill="none"
//                       stroke="#E5E7EB"
//                       strokeWidth="3"
//                     />
//                     <path
//                       d="M18 2.0845
//                         a 15.9155 15.9155 0 0 1 0 31.831
//                         a 15.9155 15.9155 0 0 1 0 -31.831"
//                       fill="none"
//                       stroke={similarityScore >= 70 ? "#10B981" : similarityScore >= 40 ? "#F59E0B" : "#EF4444"}
//                       strokeWidth="3"
//                       strokeDasharray={`${similarityScore}, 100`}
//                     />
//                   </svg>
//                   <div className="absolute inset-0 flex items-center justify-center">
//                     <span className="text-2xl font-bold">{similarityScore}%</span>
//                   </div>
//                 </div>
//               </div>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Comparison Table */}
//       <div className="overflow-x-auto border rounded-lg shadow mb-6">
//         <table className="min-w-full border-collapse">
//           <thead className="bg-gray-100">
//             <tr>
//               <th className="border px-4 py-3 text-left font-semibold">Parameter</th>
//               {data.appointments.map((appId, idx) => (
//                 <th key={appId} className="border px-4 py-3 text-left font-semibold">
//                   App {idx + 1} (ID: {appId})
//                 </th>
//               ))}
//               <th className="border px-4 py-3 text-left font-semibold">Status</th>
//               <th className="border px-4 py-3 text-left font-semibold">Notes</th>
//             </tr>
//           </thead>
//           <tbody>
//             {data.comparisons.map((comp, idx) => (
//               <tr
//                 key={idx}
//                 className={comp.status === "match" 
//                   ? "bg-green-50 hover:bg-green-100" 
//                   : "bg-red-50 hover:bg-red-100"
//                 }
//               >
//                 <td className="border px-4 py-3 font-medium">{comp.parameter}</td>
//                 {data.appointments.map(appId => (
//                   <td key={appId} className="border px-4 py-3">
//                     <div className="font-medium">
//                       {comp.values[appId]?.value || "N/A"}
//                     </div>
//                     <div className="text-sm text-gray-600">
//                       {comp.values[appId]?.unit} 
//                       {comp.values[appId]?.reference_range && 
//                         ` (${comp.values[appId].reference_range})`}
//                     </div>
//                   </td>
//                 ))}
//                 <td className="border px-4 py-3">
//                   <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
//                     comp.status === "match" 
//                       ? "bg-green-100 text-green-800" 
//                       : "bg-red-100 text-red-800"
//                   }`}>
//                     {comp.status === "match" ? "✓ Match" : "✗ Different"}
//                   </span>
//                 </td>
//                 <td className="border px-4 py-3 text-sm text-gray-600">
//                   {comp.notes || "-"}
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>

//       {/* Detailed Analysis */}
//       <div className="bg-white border rounded-lg shadow p-6">
//         <h2 className="text-xl font-semibold mb-4">Detailed Analysis</h2>
//         <div className="space-y-4">
//           {data.comparisons.map((comp, idx) => (
//             <div key={idx} className="border-l-4 pl-4 border-blue-300">
//               <h3 className="font-medium text-gray-800">{comp.parameter}</h3>
//               <p className="text-sm text-gray-600 mt-1">
//                 {comp.status === "match" 
//                   ? "Values are within acceptable range of each other."
//                   : "Values show significant variation between appointments."}
//               </p>
//               {comp.differences && (
//                 <div className="mt-2 text-sm bg-gray-50 p-2 rounded">
//                   <span className="font-medium">Differences:</span> {comp.differences}
//                 </div>
//               )}
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default TestSimilarityPage;

// ======================================================================
import React, { useEffect, useState, useContext } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { toast } from "react-hot-toast";

const TestSimilarityPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { API_BASE } = useContext(AppContext);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [similarityScore, setSimilarityScore] = useState(null);
  const [detailedView, setDetailedView] = useState({});

  useEffect(() => {
    const ids = searchParams.get("ids");
    const params = searchParams.get("params");

    if (!ids || !params) {
      toast.error("Missing appointment IDs or parameters");
      navigate(-1);
      return;
    }

    const fetchSimilarityAnalysis = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/api/test/similarity`, {
          params: { ids, params }
        });
        setData(res.data);
        calculateSimilarityScore(res.data);
        toast.success("Similarity analysis completed successfully");
      } catch (err) {
        console.error(err);
        toast.error("Failed to analyze similarity");
        navigate(-1);
      } finally {
        setLoading(false);
      }
    };

    fetchSimilarityAnalysis();
  }, [searchParams, API_BASE, navigate]);

  const calculateSimilarityScore = (analysisData) => {
    if (!analysisData.comparisons || analysisData.comparisons.length === 0) {
      setSimilarityScore(null);
      return;
    }

    const totalParams = analysisData.comparisons.length;
    const matchingParams = analysisData.comparisons.filter(
      comp => comp.status === "match"
    ).length;

    const score = Math.round((matchingParams / totalParams) * 100);
    setSimilarityScore(score);
  };

  const toggleDetailedView = (index) => {
    setDetailedView(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "match":
        return (
          <div className="flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
            <span>Match</span>
          </div>
        );
      case "different":
        return (
          <div className="flex items-center">
            <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
            <span>Different</span>
          </div>
        );
      case "missing":
        return (
          <div className="flex items-center">
            <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
            <span>Missing</span>
          </div>
        );
      default:
        return <span>{status}</span>;
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    if (score >= 40) return "text-orange-600";
    return "text-red-600";
  };

  const getScoreBgColor = (score) => {
    if (score >= 80) return "bg-green-100";
    if (score >= 60) return "bg-yellow-100";
    if (score >= 40) return "bg-orange-100";
    return "bg-red-100";
  };

  const handleBack = () => {
    navigate(-1);
  };

  const handleNewAnalysis = () => {
    const ids = searchParams.get("ids");
    navigate(`/show-test?ids=${ids}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
        <p className="mt-4 text-gray-600">Analyzing test similarities...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">
            No similarity data found
          </h2>
          <button
            onClick={handleBack}
            className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Go back to analysis
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={handleBack}
            className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium mb-6 group"
          >
            <svg 
              className="w-5 h-5 mr-2 transform group-hover:-translate-x-1 transition-transform" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Analysis
          </button>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                Test Parameter Similarity Analysis
              </h1>
              <p className="text-gray-600 mt-2">
                Comparing selected parameters across multiple appointments
              </p>
            </div>
            <button
              onClick={handleNewAnalysis}
              className="inline-flex items-center justify-center px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors font-medium"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Analysis
            </button>
          </div>
        </div>

        {/* Summary Card */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl shadow-sm p-6 mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Appointments Info */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-blue-800">Appointments Analyzed</h3>
              <div className="flex flex-wrap gap-2">
                {data.appointments.map((id, idx) => (
                  <div 
                    key={id} 
                    className="bg-white border border-blue-200 rounded-lg px-4 py-2 flex items-center space-x-2"
                  >
                    <span className="text-blue-600 font-bold">App {idx + 1}</span>
                    <span className="text-gray-600">ID: {id}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Parameters Info */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-blue-800">Parameters Compared</h3>
              <div className="flex flex-wrap gap-2">
                {data.parameters.map((param, idx) => (
                  <span 
                    key={idx} 
                    className="bg-white border border-indigo-200 text-indigo-700 px-3 py-1.5 rounded-lg text-sm font-medium"
                  >
                    {param}
                  </span>
                ))}
              </div>
            </div>

            {/* Similarity Score */}
            {similarityScore !== null && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-800">Similarity Score</h3>
                <div className="flex items-center justify-center lg:justify-start">
                  <div className="relative w-48 h-48">
                    <svg className="w-full h-full" viewBox="0 0 36 36">
                      <path
                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#E5E7EB"
                        strokeWidth="3"
                      />
                      <path
                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke={
                          similarityScore >= 80 
                            ? "#10B981" 
                            : similarityScore >= 60 
                            ? "#F59E0B" 
                            : similarityScore >= 40 
                            ? "#F97316" 
                            : "#EF4444"
                        }
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={`${similarityScore}, 100`}
                        transform="rotate(-90 18 18)"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className={`text-4xl font-bold ${getScoreColor(similarityScore)}`}>
                        {similarityScore}%
                      </span>
                      <span className={`text-sm mt-2 px-3 py-1 rounded-full ${getScoreBgColor(similarityScore)} ${getScoreColor(similarityScore)}`}>
                        {similarityScore >= 80 
                          ? "High Similarity" 
                          : similarityScore >= 60 
                          ? "Moderate Similarity" 
                          : similarityScore >= 40 
                          ? "Low Similarity" 
                          : "Poor Similarity"
                        }
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Summary Stats */}
          {data.comparisons && (
            <div className="mt-6 pt-6 border-t border-blue-200">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-green-50 border border-green-200 rounded-xl">
                  <div className="text-2xl font-bold text-green-700">
                    {data.comparisons.filter(c => c.status === "match").length}
                  </div>
                  <div className="text-sm text-green-600 font-medium">Matching Parameters</div>
                </div>
                <div className="text-center p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="text-2xl font-bold text-red-700">
                    {data.comparisons.filter(c => c.status === "different").length}
                  </div>
                  <div className="text-sm text-red-600 font-medium">Different Parameters</div>
                </div>
                <div className="text-center p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                  <div className="text-2xl font-bold text-yellow-700">
                    {data.comparisons.filter(c => c.status === "missing").length}
                  </div>
                  <div className="text-sm text-yellow-600 font-medium">Missing Data</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Comparison Table */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-xl font-semibold text-gray-800">Parameter Comparison</h2>
            <p className="text-gray-600 text-sm mt-1">
              Detailed comparison of each parameter across selected appointments
            </p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Parameter
                  </th>
                  {data.appointments.map((appId, idx) => (
                    <th key={appId} className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${
                          idx === 0 ? 'bg-blue-500' : 
                          idx === 1 ? 'bg-green-500' : 
                          idx === 2 ? 'bg-purple-500' : 
                          idx === 3 ? 'bg-yellow-500' : 'bg-gray-500'
                        }`}></div>
                        <span>App {idx + 1}</span>
                        <span className="text-gray-500 text-xs">(ID: {appId})</span>
                      </div>
                    </th>
                  ))}
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Comparison Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {data.comparisons.map((comp, idx) => (
                  <React.Fragment key={idx}>
                    <tr className={`hover:bg-gray-50 ${
                      comp.status === "match" 
                        ? "bg-green-50 hover:bg-green-100" 
                        : comp.status === "different"
                        ? "bg-red-50 hover:bg-red-100"
                        : "bg-yellow-50 hover:bg-yellow-100"
                    }`}>
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-gray-900">{comp.parameter}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          ID: {idx + 1}
                        </div>
                      </td>
                      
                      {data.appointments.map(appId => (
                        <td key={appId} className="px-6 py-4">
                          <div className="space-y-2">
                            <div className="text-lg font-bold text-gray-900">
                              {comp.values[appId]?.value || (
                                <span className="text-gray-400 italic">N/A</span>
                              )}
                            </div>
                            <div className="text-sm text-gray-600">
                              {comp.values[appId]?.unit && (
                                <span>{comp.values[appId].unit}</span>
                              )}
                              {comp.values[appId]?.reference_range && (
                                <span className="ml-2 text-gray-500">
                                  (Ref: {comp.values[appId].reference_range})
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                      ))}
                      
                      <td className="px-6 py-4">
                        <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${
                          comp.status === "match"
                            ? "bg-green-100 text-green-800"
                            : comp.status === "different"
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}>
                          {getStatusIcon(comp.status)}
                        </div>
                        <div className="text-xs text-gray-500 mt-2 max-w-xs">
                          {comp.notes}
                        </div>
                      </td>
                      
                      <td className="px-6 py-4">
                        <button
                          onClick={() => toggleDetailedView(idx)}
                          className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          {detailedView[idx] ? (
                            <>
                              <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                              </svg>
                              Hide Details
                            </>
                          ) : (
                            <>
                              <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                              </svg>
                              View Details
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                    
                    {/* Detailed View */}
                    {detailedView[idx] && (
                      <tr className="bg-gray-50">
                        <td colSpan={data.appointments.length + 3} className="px-6 py-4">
                          <div className="bg-white border border-gray-200 rounded-lg p-4">
                            <h4 className="font-semibold text-gray-800 mb-3">
                              Detailed Analysis for "{comp.parameter}"
                            </h4>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Status Summary */}
                              <div>
                                <h5 className="text-sm font-medium text-gray-700 mb-2">Status Summary</h5>
                                <div className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium mb-3 ${
                                  comp.status === "match"
                                    ? "bg-green-50 text-green-700 border border-green-200"
                                    : comp.status === "different"
                                    ? "bg-red-50 text-red-700 border border-red-200"
                                    : "bg-yellow-50 text-yellow-700 border border-yellow-200"
                                }`}>
                                  {comp.status === "match" 
                                    ? "✓ Values are within acceptable range" 
                                    : comp.status === "different"
                                    ? "✗ Values show significant variation"
                                    : "⚠ Data missing in some appointments"}
                                </div>
                                <p className="text-sm text-gray-600">{comp.notes}</p>
                              </div>
                              
                              {/* Values Table */}
                              <div>
                                <h5 className="text-sm font-medium text-gray-700 mb-2">Values by Appointment</h5>
                                <div className="overflow-hidden border border-gray-200 rounded-lg">
                                  <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                      <tr>
                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase">Appointment</th>
                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase">Value</th>
                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase">Unit</th>
                                      </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                      {data.appointments.map(appId => (
                                        <tr key={appId}>
                                          <td className="px-3 py-2 text-sm font-medium text-gray-900">
                                            App {data.appointments.indexOf(appId) + 1}
                                          </td>
                                          <td className="px-3 py-2">
                                            <span className={`text-sm font-semibold ${
                                              comp.values[appId]?.value 
                                                ? "text-gray-900" 
                                                : "text-gray-400"
                                            }`}>
                                              {comp.values[appId]?.value || "Not Available"}
                                            </span>
                                          </td>
                                          <td className="px-3 py-2 text-sm text-gray-600">
                                            {comp.values[appId]?.unit || "-"}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                            
                            {/* Differences */}
                            {comp.differences && (
                              <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                <h5 className="text-sm font-medium text-gray-700 mb-1">Detailed Differences:</h5>
                                <p className="text-sm text-gray-600">{comp.differences}</p>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Table Footer */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between text-sm text-gray-600">
              <div>
                Showing {data.comparisons.length} parameters • 
                <span className="mx-2">•</span>
                {data.comparisons.filter(c => c.status === "match").length} matches • 
                <span className="mx-2">•</span>
                {data.comparisons.filter(c => c.status === "different").length} differences
              </div>
              <div className="mt-2 md:mt-0">
                Analysis completed at {new Date().toLocaleTimeString()}
              </div>
            </div>
          </div>
        </div>

        {/* Overall Analysis */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Overall Analysis Summary</h2>
          
          <div className="space-y-6">
            {similarityScore !== null && (
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">Similarity Score Analysis</h3>
                <div className="flex items-center space-x-4">
                  <div className="flex-1 bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${
                        similarityScore >= 80 
                          ? "bg-green-500" 
                          : similarityScore >= 60 
                          ? "bg-yellow-500" 
                          : similarityScore >= 40 
                          ? "bg-orange-500" 
                          : "bg-red-500"
                      }`}
                      style={{ width: `${similarityScore}%` }}
                    ></div>
                  </div>
                  <span className={`text-lg font-bold ${getScoreColor(similarityScore)}`}>
                    {similarityScore}%
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  {similarityScore >= 80 
                    ? "High similarity indicates consistent test results across appointments." 
                    : similarityScore >= 60 
                    ? "Moderate similarity with some variations observed." 
                    : similarityScore >= 40 
                    ? "Low similarity with significant variations between appointments." 
                    : "Poor similarity suggests inconsistent test results that may require attention."}
                </p>
              </div>
            )}
            
            <div>
              <h3 className="text-lg font-medium text-gray-700 mb-2">Recommendations</h3>
              <ul className="space-y-2">
                {data.comparisons.filter(c => c.status === "match").length > 0 && (
                  <li className="flex items-start">
                    <svg className="w-5 h-5 text-green-500 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-gray-700">
                      <span className="font-medium">{data.comparisons.filter(c => c.status === "match").length} parameters</span> show consistent values across all appointments.
                    </span>
                  </li>
                )}
                {data.comparisons.filter(c => c.status === "different").length > 0 && (
                  <li className="flex items-start">
                    <svg className="w-5 h-5 text-red-500 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <span className="text-gray-700">
                      <span className="font-medium">{data.comparisons.filter(c => c.status === "different").length} parameters</span> show significant variations and may require further investigation.
                    </span>
                  </li>
                )}
                {data.comparisons.filter(c => c.status === "missing").length > 0 && (
                  <li className="flex items-start">
                    <svg className="w-5 h-5 text-yellow-500 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <span className="text-gray-700">
                      <span className="font-medium">{data.comparisons.filter(c => c.status === "missing").length} parameters</span> have missing data in some appointments.
                    </span>
                  </li>
                )}
              </ul>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
              <div className="flex justify-end space-x-4">
                <button
                  onClick={handleBack}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Back to Analysis
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Export Report
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Test Similarity Analysis Report • Generated on {new Date().toLocaleDateString()}</p>
          <p className="mt-1">This analysis compares parameter values across multiple appointments to identify patterns and variations.</p>
        </div>
      </div>
    </div>
  );
};

export default TestSimilarityPage;


