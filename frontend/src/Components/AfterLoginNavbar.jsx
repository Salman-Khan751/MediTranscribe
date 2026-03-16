import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import { toast } from "react-hot-toast"; 

const AfterLoginNavbar = () => {
  const { role, logout } = useContext(AppContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout(); // clears token + role + localStorage
    toast.success("Logout successfully ");
    navigate("/"); // send user back to home/login
  };

  return (
    <div className="flex justify-between items-center px-4 sm:px-10 py-3 sm:w-[1170px] md:w-[1320px] lg:w-[1550px] border-b bg-white">
      {/* Left side logo + role */}
      <div className="flex items-center gap-2 text-xs">
        <img
          className="w-40 sm:w-48 cursor-pointer"
          src={assets.Dashboard_logo}
          alt="MediCare"
          onClick={() => navigate("/")}
        />
        <p className="border px-2.5 py-0.5 rounded-full border-gray-500 text-gray-600">
          {role || "User"}
        </p>
      </div>

      {/* Right side logout */}
      <button
        onClick={handleLogout}
        className="bg-primary text-white text-sm px-10 py-2 rounded-full hover:bg-primary/80 transition"
      >
        Logout
      </button>
    </div>
  );
};

export default AfterLoginNavbar;
