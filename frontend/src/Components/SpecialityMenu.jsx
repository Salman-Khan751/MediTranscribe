import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppContext } from "../context/AppContext";
import { specializationIcons } from "../assets/assets";
import axios from "axios";

const SpecialityMenu = () => {
  const { API_BASE } = useContext(AppContext);
  const [speciality, setSpeciality] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch specialization list
  const fetchSpecialization = async () => {
    try {
      const res = await axios.get(`${API_BASE}/specialization/menu`);
      setSpeciality(res.data);
    } catch (err) {
      console.error("Error fetching specialization:", err);
      setError("Failed to load specialization.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpecialization();
  }, []);

  return (
    <div
      id='speciality'
      className='flex flex-col items-center gap-4 pt-20 pb-7 text-gray-800 w-full'
    >
      <h1 className='text-3xl font-medium'>Find by Speciality</h1>
      <p className='sm:w-1/3 text-center text-sm'>
        Simply browse through our extensive list of trusted doctors,
        schedule your appointment hassle-free.
      </p>

      {/* Scrollable Row */}
      <div className="w-[500px] overflow-x-auto scroll-smooth no-scrollbar">
        <div className="flex gap-6 py-5 mb-0">
          {speciality.map((item, index) => {
            const Icon = specializationIcons[item.specialization];
            return (
              <Link
                key={index}
                onClick={() => scrollTo(0, 0)}
                className="flex flex-col items-center 
                           text-xs cursor-pointer flex-shrink-0 
                           hover:translate-y-[-10px] transition-all duration-500"
                to={`/doctors/${item.specialization}`}
              >
                {Icon && (
                  <Icon className="w-10 h-10 sm:w-16 mb-2 
                                   bg-gray-200 text-primary rounded-full" />
                )}
                <p className="mb-2">{item.specialization}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SpecialityMenu;
