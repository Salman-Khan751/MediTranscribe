import React, { useState, useEffect, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";
import { AppContext } from "../context/AppContext";

const SectionTable = ({ title, data }) => (
  <div className="mb-8">
    <h2 className="text-lg font-semibold mb-3">{title}</h2>
    <div className="overflow-x-auto">
      <table className="w-full border border-gray-200 rounded">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-3 text-left border">App 1</th>
            <th className="p-3 text-left border">App 2</th>
            <th className="p-3 text-center border">Similarity</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="p-3 border text-sm whitespace-pre-wrap">{data.app1_text || "—"}</td>
            <td className="p-3 border text-sm whitespace-pre-wrap">{data.app2_text || "—"}</td>
            <td className="p-3 border text-center font-bold text-blue-600">{data.similarity}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
);

const DataSimilarityPage = () => {
  const [searchParams] = useSearchParams();
  const { API_BASE } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const idsParam = searchParams.get("ids");
    if (!idsParam) return;

    const appointmentIds = idsParam.split(",").map(Number);

    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await axios.post(`${API_BASE}/api/Data/similarity`, {
          appointmentIds
        });
        setResult(res.data);
        toast.success("Similarity analysis completed");
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch similarity");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [searchParams, API_BASE]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">RX Section-wise Similarity Analysis</h1>
      {result &&
        Object.entries(result.sections).map(([key, value]) => (
          <SectionTable key={key} title={key.replace(/_/g, " ").toUpperCase()} data={value} />
        ))}
    </div>
  );
};

export default DataSimilarityPage;
