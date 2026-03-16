import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../context/AppContext";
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
  LabelList,
} from "recharts";
import {
  PieChart as PieIcon,
  BarChart as BarIcon,
  TrendingUp,
  Star,
  UserCheck,
} from "lucide-react";

/* GRADIENT COLORS */
const GRADIENT_COLORS = [
  ["#6366F1", "#8B5CF6"],
  ["#10B981", "#34D399"],
  ["#F59E0B", "#FBBF24"],
  ["#EF4444", "#F87171"],
  ["#0EA5E9", "#38BDF8"],
];

const Rating = () => {
  const { API_BASE } = useContext(AppContext);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  /* FETCH DATA */
  const fetchRatingData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/rating`);
      setData(res.data || []);
    } catch (err) {
      console.error("Error fetching rating data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRatingData();
  }, []);

  /* TOTALS */
  const totalAverage = data.reduce((s, i) => s + Number(i.Average || 0), 0);
  const totalRatings = data.reduce((s, i) => s + Number(i.Rating || 0), 0);
  const totalDoctorRates = data.reduce((s, i) => s + Number(i.Doctor_rate || 0), 0);

  /* PIE LABEL */
  const renderPieLabel = ({ name, value }) => {
    const percent = totalAverage > 0 ? ((value / totalAverage) * 100).toFixed(1) : 0;
    return `${name} (${percent}%)`;
  };

  /* STAR RENDER */
  const renderStars = (value) =>
    [...Array(5)].map((_, i) => (
      <Star
        key={i}
        size={16}
        className={
          i < Math.round(value)
            ? "text-yellow-400 fill-yellow-400"
            : "text-gray-300"
        }
      />
    ));

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-indigo-50/30 p-4 md:p-8 space-y-8">

      {/* HEADER */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-3xl blur-3xl" />
        <div className="relative bg-white/80 backdrop-blur-xl rounded-2xl p-8 border border-white/50 shadow-lg">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-transparent bg-clip-text">
                Rating Analytics
              </h1>
              <p className="text-gray-600 mt-2 font-medium">
                Insights based on section-wise ratings
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full md:w-auto">
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Total Average</p>
                    <p className="text-2xl font-bold mt-1">{totalAverage.toFixed(1)}</p>
                  </div>
                  <TrendingUp size={24} />
                </div>
              </div>

              <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Total Ratings</p>
                    <p className="text-2xl font-bold mt-1">{totalRatings}</p>
                  </div>
                  <Star size={24} />
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Doctor Ratings</p>
                    <p className="text-2xl font-bold mt-1">{totalDoctorRates}</p>
                  </div>
                  <UserCheck size={24} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-indigo-50">
            <tr>
              <th className="p-4 text-left">Section</th>
              <th className="p-4 text-left">Rating</th>
              <th className="p-4 text-left">Doctor Rate</th>
              <th className="p-4 text-left">Average</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="4" className="p-6 text-center">Loading...</td>
              </tr>
            ) : data.length ? (
              data.map((row) => (
                <tr key={row.id} className="border-t hover:bg-indigo-50/40">
                  <td className="p-4 font-medium">{row.Sections}</td>
                  <td className="p-4">{row.Rating}</td>
                  <td className="p-4">{row.Doctor_rate}</td>
                  <td className="p-4 flex items-center gap-2">
                    {renderStars(row.Average)}
                    <span className="font-bold text-indigo-600">{row.Average}</span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="p-6 text-center text-gray-500">No data available</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* PIE CHART */}
        <div className="bg-gradient-to-br from-white to-indigo-50/30 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
              <PieIcon className="text-white" size={20} />
            </div>
            <div>
              <h3 className="text-xl font-bold">Average Distribution</h3>
              <p className="text-sm text-gray-600">Section-wise percentage</p>
            </div>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <defs>
                  {data.map((_, i) => (
                    <linearGradient key={i} id={`g${i}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={GRADIENT_COLORS[i % 5][0]} />
                      <stop offset="100%" stopColor={GRADIENT_COLORS[i % 5][1]} />
                    </linearGradient>
                  ))}
                </defs>
                <Pie
                  data={data}
                  dataKey="Average"
                  nameKey="Sections"
                  innerRadius={60}
                  outerRadius={120}
                  paddingAngle={2}
                  labelLine={false}
                  label={renderPieLabel}
                >
                  {data.map((_, i) => (
                    <Cell key={i} fill={`url(#g${i})`} stroke="white" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* BAR CHART */}
        <div className="bg-gradient-to-br from-white to-emerald-50/30 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg">
              <BarIcon className="text-white" size={20} />
            </div>
            <div>
              <h3 className="text-xl font-bold">Doctor Rating Analysis</h3>
              <p className="text-sm text-gray-600">Values per section</p>
            </div>
          </div>
          <div className="p-6">
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={data}>
                <defs>
                  <linearGradient id="doctorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#34D399" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="Sections" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Doctor_rate" fill="url(#doctorGradient)" radius={[8,8,0,0]}>
                  <LabelList dataKey="Doctor_rate" position="top" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Rating;