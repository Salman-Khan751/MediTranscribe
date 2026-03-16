import { createContext, useState, useEffect } from "react";
import { doctors } from "../assets/assets";

export const AppContext = createContext();

const AppContextProvider = ({ children }) => {
  const currencySymbol = "$";
  const API_BASE = "http://127.0.0.1:5000"; // adjust if needed

  // Token, role & userId global state
  const [aToken, setAToken] = useState(null);
  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState(null);

  // Loading state
  const [loading, setLoading] = useState(true);

  // Load saved auth info from localStorage
  useEffect(() => {
    const savedToken = localStorage.getItem("aToken");
    const savedRole = localStorage.getItem("role");
    const savedUserId = localStorage.getItem("userId");

    if (savedToken) setAToken(savedToken);
    if (savedRole) setRole(savedRole);
    if (savedUserId) setUserId(savedUserId);

    setLoading(false); // done loading
  }, []);

  const logout = () => {
    setAToken(null);
    setRole(null);
    setUserId(null);
    localStorage.removeItem("aToken");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
  };

  const value = {
    doctors,
    currencySymbol,
    aToken,
    setAToken,
    role,
    setRole,
    logout,
    userId,
    setUserId,
    API_BASE,
    loading, // expose loading
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export default AppContextProvider;
