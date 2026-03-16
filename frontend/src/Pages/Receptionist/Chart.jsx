import React, { useEffect, useState, useContext } from "react";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import {
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { PieChart as PieIcon, BarChart as BarIcon, TrendingUp, Users, FileText } from "lucide-react";

const COLORS = [
  "#6366F1", // Indigo
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#8B5CF6", // Purple
  "#0EA5E9", // Blue
];

const GRADIENT_COLORS = [
  ["#6366F1", "#8B5CF6"], // Indigo to Purple
  ["#10B981", "#34D399"], // Emerald to Teal
  ["#F59E0B", "#FBBF24"], // Amber to Yellow
  ["#EF4444", "#F87171"], // Red to Light Red
  ["#8B5CF6", "#A78BFA"], // Purple to Light Purple
  ["#0EA5E9", "#38BDF8"], // Blue to Light Blue
];

const Chart = () => {
  const { API_BASE } = useContext(AppContext);
  const [editData, setEditData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEditData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/api/edit`);
      setEditData(response.data);
    } catch (err) {
      console.error("Error fetching edit data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEditData();
  }, []);

  const totalAverage = editData.reduce((sum, item) => sum + (item.Average || 0), 0);
  const totalDoctors = editData.reduce((sum, item) => sum + (item.Doctor_count || 0), 0);
  const totalSentences = editData.reduce((sum, item) => sum + (item.sentence_count || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-indigo-50/30 p-4 md:p-8 space-y-8">
      {/* HEADER SECTION */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-3xl blur-3xl" />
        <div className="relative bg-white/80 backdrop-blur-xl rounded-2xl p-8 border border-white/50 shadow-lg">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-transparent bg-clip-text">
                Analytics
              </h1>
              <p className="text-gray-600 mt-2 font-medium">
                Visual insights from Edit Data
              </p>
            </div>
            
            {/* STATS CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full md:w-auto">
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Total Average</p>
                    <p className="text-2xl font-bold mt-1">{totalAverage.toFixed(1)}</p>
                  </div>
                  <TrendingUp className="opacity-80" size={24} />
                </div>
              </div>

              <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Total Doctors Edit</p>
                    <p className="text-2xl font-bold mt-1">{totalDoctors}</p>
                  </div>
                  <Users className="opacity-80" size={24} />
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Total Sentences</p>
                    <p className="text-2xl font-bold mt-1">{totalSentences}</p>
                  </div>
                  <FileText className="opacity-80" size={24} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-600 text-transparent bg-clip-text">
            Data Overview
          </h2>
          <p className="text-gray-600 mt-1">Detailed breakdown by section</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-gray-50 to-indigo-50/50 border-b border-gray-200">
                <th className="p-4 text-left font-semibold text-gray-700">Section</th>
                <th className="p-4 text-left font-semibold text-gray-700">Sentences</th>
                <th className="p-4 text-left font-semibold text-gray-700">No.Edits</th>
                <th className="p-4 text-left font-semibold text-gray-700">Edits Doctors</th>
                <th className="p-4 text-left font-semibold text-gray-700">Average</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center p-8">
                    <div className="flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-2"></div>
                      <div className="text-gray-500">Loading data...</div>
                    </div>
                  </td>
                </tr>
              ) : editData.length > 0 ? (
                editData.map((row, index) => (
                  <tr
                    key={index}
                    className="border-b border-gray-100 hover:bg-gradient-to-r hover:from-indigo-50/50 hover:to-blue-50/50 transition-all duration-200"
                  >
                    <td className="p-4 font-medium text-gray-800">{row.Section}</td>
                    <td className="p-4">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full bg-indigo-400 mr-2"></div>
                        {row.sentence_count}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-sm font-medium">
                        {row.count}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full bg-emerald-400 mr-2"></div>
                        {row.Doctor_count}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text">
                        {row.Average}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center p-8 text-gray-500">
                    No data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* PIE CHART */}
        <div className="bg-gradient-to-br from-white to-indigo-50/30 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                <PieIcon className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">Average Distribution</h3>
                <p className="text-sm text-gray-600">Percentage breakdown by section</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
              </div>
            ) : editData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <defs>
                    {editData.map((_, index) => {
                      const gradientColors = GRADIENT_COLORS[index % GRADIENT_COLORS.length] || GRADIENT_COLORS[0];
                      return (
                        <linearGradient key={index} id={`color${index}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={gradientColors[0]} />
                          <stop offset="100%" stopColor={gradientColors[1]} />
                        </linearGradient>
                      );
                    })}
                  </defs>
                  <Pie
                    data={editData}
                    dataKey="Average"
                    nameKey="Section"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={2}
                    labelLine={false}
                    label={({ name, value }) => {
                      const percent = totalAverage > 0 ? ((value / totalAverage) * 100).toFixed(1) : 0;
                      return `${name}\n${percent}%`;
                    }}
                  >
                    {editData.map((_, index) => (
                      <Cell 
                        key={index} 
                        fill={`url(#color${index})`} 
                        stroke="white" 
                        strokeWidth={2}
                        className="transition-opacity hover:opacity-90 cursor-pointer"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '10px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      padding: '12px',
                    }}
                    formatter={(value) => {
                      const percent = totalAverage > 0 ? ((value / totalAverage) * 100).toFixed(1) : 0;
                      return [`${value} (${percent}%)`, "Average"];
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-64">
                <PieIcon className="text-gray-300 mb-4" size={48} />
                <p className="text-gray-500">No data available for chart</p>
              </div>
            )}
          </div>
        </div>

        {/* BAR CHART */}
        <div className="bg-gradient-to-br from-white to-emerald-50/30 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg">
                <BarIcon className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">Doctor Edits Count Analysis</h3>
                <p className="text-sm text-gray-600">Distribution across sections</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
              </div>
            ) : editData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={editData}>
                  <defs>
                    <linearGradient id="doctorGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#34D399" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis 
                    dataKey="Section" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '10px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      padding: '12px',
                    }}
                    cursor={{ fill: 'rgba(16, 185, 129, 0.1)' }}
                    formatter={(value) => [value, "Doctor Count"]}
                  />
                  <Legend />
                  <Bar
                    dataKey="Doctor_count"
                    name="Doctors Edits"
                    radius={[8, 8, 0, 0]}
                    barSize={32}
                    fill="url(#doctorGradient)"
                    className="transition-all hover:opacity-90 cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-64">
                <BarIcon className="text-gray-300 mb-4" size={48} />
                <p className="text-gray-500">No data available for chart</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chart;