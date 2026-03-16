import { useState, useContext, useEffect, useRef } from "react";
import { AppContext } from "../context/AppContext";
import { NavLink } from "react-router-dom";
import { assets } from "../assets/assets";
import { ChevronLeft, ChevronRight } from "lucide-react";


const Sidebar = () => {
  const { role } = useContext(AppContext);
  const [isOpen, setIsOpen] = useState(true);
  const [sidebarHeight, setSidebarHeight] = useState(800); // default min height

  const sidebarRef = useRef(null);

  // --- AUTO-SET SIDEBAR HEIGHT BASED ON ROUTE HEIGHT ---
  useEffect(() => {
    const routeContainer = document.getElementById("route-container");

    if (!routeContainer) return;

    const updateHeight = () => {
      const contentHeight = routeContainer.offsetHeight;

      const finalHeight = contentHeight < 800 ? 800 : contentHeight;

      setSidebarHeight(finalHeight);
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(routeContainer);

    return () => resizeObserver.disconnect();
  }, []);

  // --- MENU ITEMS BASED ON ROLE ---
  let menuItems = [];

  if (role === "Patient") {
    menuItems = [
      { name: "Home", path: "/user-dashboard", icon: assets.home_icon },
      { name: "Appointments", path: "/all-appointments", icon: assets.appointment_icon },
      { name: "History", path: "/history", icon: assets.History_2 },
      { name: "Profile", path: "/user-profile", icon: assets.Profile },
    ];
  } else if (role === "Nurse") {
    menuItems = [
      { name: "Add Vitals", path: "/nurse_dashboard", icon: assets.add_icon },
      { name: "Profile", path: "/profile", icon: assets.Profile },
    ];
  } else if (role === "Doctor") {
    menuItems = [
      { name: "Dashboard", path: "/dashboard", icon: assets.home_icon },
      { name: "Session List", path: "/session/list", icon: assets.list },
      { name: "Profile", path: "/profile", icon: assets.Profile },
    ];
  } else if (role === "Receptionist") {
    menuItems = [
      { name: "Dashboard", path: "/receptionist-dashboard", icon: assets.home_icon },
      { name: "Add Patient", path: "/addnew", icon: assets.add_icon },
      { name: "Search To Add Test", path: "/search", icon: assets.search_engine },
      { name: "Chart", path: "/chart", icon: assets.graph },
      { name: "Rating", path: "/rating", icon: assets.Rating },
      { name: "Similarity of RX", path: "/Similarity", icon: assets.Similarity },
      { name: "Similarity", path: "/Datasimilarity", icon: assets.DataSimilarity },
      { name: "TestSimilarity", path: "/Testsimilarity", icon: assets.DataSimilarity },
      { name: "Profile", path: "/receptionist-profile", icon: assets.Profile },
    ];
  }

  return (
    <div className="flex">
      <div
        ref={sidebarRef}
        style={{ height: sidebarHeight }}
        className={`relative bg-white border-r shadow-md transition-all duration-500 
          ${isOpen ? "w-64" : "w-20"}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-5 border-b">
          {isOpen && <h1 className="text-xl font-bold text-primary">MediCare</h1>}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-1 rounded-full bg-primary text-white hover:bg-primary/80 shadow-md transition"
          >
            {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>
        </div>

        {/* Menu */}
        <ul className="text-gray-600 mt-5 space-y-1">
          {menuItems.map((item, idx) => (
            <NavLink
              key={idx}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 py-3 px-4 rounded-md mx-2 
                 hover:bg-primary/10 hover:text-primary transition-all 
                 ${isActive ? "bg-gradient-to-r from-primary/20 to-primary/10 text-primary font-semibold" : ""}`
              }
            >
              <img src={item.icon} alt="" className="w-5 h-5" />
              {isOpen && <span>{item.name}</span>}
            </NavLink>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
