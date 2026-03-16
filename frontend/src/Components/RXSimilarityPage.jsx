import React, { useEffect, useState, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { toast } from "react-hot-toast";

const RXSimilarityPage = () => {
  const [searchParams] = useSearchParams();
  const { API_BASE } = useContext(AppContext);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = searchParams.get("ids");
    if (!ids) return;

    const fetchComparison = async () => {
      try {
        setLoading(true);
        const res = await axios.get(
          `${API_BASE}/api/prescriptions/appointment`,
          { params: { ids } }
        );
        setData(res.data);
        toast.success("RX similarity analysis completed");
      } catch (err) {
        console.error(err);
        toast.error("Failed to load RX comparison");
      } finally {
        setLoading(false);
      }
    };

    fetchComparison();
  }, [searchParams, API_BASE]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">RX Similarity Analysis</h1>

      <div className="overflow-x-auto border rounded-lg shadow">
        <table className="min-w-full border-collapse">
          <thead className="bg-gray-100">
            <tr>
              {data.appointments.map((id, idx) => (
                <th
                  key={id}
                  className="border px-4 py-2 text-left font-semibold"
                >
                  App {idx + 2}
                </th>
              ))}
              <th className="border px-4 py-2 text-left font-semibold">
                Match
              </th>
            </tr>
          </thead>

          <tbody>
            {data.rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={row.match ? "bg-green-50" : "hover:bg-gray-50"}
              >
                {data.appointments.map(appId => (
                  <td key={appId} className="border px-4 py-2">
                    {row.apps[appId] || "-"}
                  </td>
                ))}
                <td className="border px-4 py-2 font-semibold text-green-700">
                  {row.match || "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RXSimilarityPage;

