import { useEffect, useState, useContext } from "react";
import { assets } from "../../assets/assets";
import { AppContext } from "../../context/AppContext";
import axios from "axios";
import { toast } from "react-hot-toast";

const STORAGE_KEY = "User-profile";

const DoctorProfile = () => {
  const { API_BASE, userId } = useContext(AppContext);

  const initialDoctor = {
    id: userId,
    name: "-------",
    picture_path: assets.Profile,
    email: "abc@gmail.com",
    phone_number: "+92 00000000",
    gender: "Other",
    age: "00",
    specialization: "---",
    year_of_experience: "00",
  };

  const [userData, setUserData] = useState(initialDoctor);
  const [form, setForm] = useState(initialDoctor);
  const [isEdit, setIsEdit] = useState(false);

  // Load doctor profile
  useEffect(() => {
    if (!userId) return;
    const fetchUser = async () => {
      try {
        const res = await axios.get(`${API_BASE}/doctor/${userId}`);
        const data = res.data;

        const mapped = {
          ...data,
          picture_path: data.picture_path || assets.Profile,
          phone_number: data.phone_number || "",
          name: data.name || "",
          email: data.email || "",
          gender: data.gender || "Other",
          age: data.age || "",
          specialization: data.specialization || "",
          year_of_experience: data.year_of_experience || "",
        };

        setUserData(mapped);
        setForm(mapped);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
      } catch (err) {
        console.error("Error loading profile:", err);
        toast.error("Failed to load profile ❌");
      }
    };
    fetchUser();
  }, [API_BASE, userId]);

  // Start editing
  const startEdit = () => {
    setForm(userData);
    setIsEdit(true);
  };

  // Save changes
  const save = async () => {
    if (!form.name?.trim()) {
      toast.error("Please enter a name.");
      return;
    }
    try {
      const payload = {
        id: userId,
        name: form.name || "",
        email: form.email || "",
        phone_number: form.phone_number || "",
        gender: form.gender || "Other",
        picture_path: form.picture_path || "",
        age: form.age || userData.age,
        specialization: form.specialization || userData.specialization,
        year_of_experience: form.year_of_experience || userData.year_of_experience,
      };

      const res = await axios.put(`${API_BASE}/update/doctor/${userId}`, payload, {
        headers: { "Content-Type": "application/json" },
      });

      if (res.status === 200) {
        setUserData(payload);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        toast.success("Profile updated successfully 🎉");
        setIsEdit(false);
      }
    } catch (err) {
      console.error("Error updating profile:", err.response?.data || err.message);
      toast.error("Failed to update profile ❌");
    }
  };

  // Image upload handler
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setForm((prev) => ({ ...prev, picture_path: reader.result || "" }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-[1000px] mx-auto mt-10">
      {/* Profile Header Card */}
      <div className="bg-white rounded-2xl shadow-md shadow-gray-200 p-8 flex gap-8 border-b bg-gradient-to-b from-[#199A8E]/10 to-transparent hover:shadow-[#199A8E]/70">
        
        {/* Left column (photo + quick info) */}
        <div className="flex flex-col items-center w-1/3 border-r pr-8">
          <img
            src={isEdit ? form.picture_path : userData.picture_path}
            alt="Profile"
            className="w-32 h-32 object-cover border-4 border-[#199A8E] rounded-full shadow-md"
          />
          {isEdit && (
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="mt-3 text-xs text-gray-500"
            />
          )}
          <h2 className="mt-4 text-xl font-bold text-gray-800">
            {isEdit ? (
              <input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="border rounded-md px-2 py-1 text-center w-full"
              />
            ) : (
              userData.name
            )}
          </h2>
          <p className="text-gray-500">
            {userData.gender}, {userData.age} yrs
          </p>

          {/* Specialization editable */}
          <p className="text-gray-500">
            <span className="text-gray-800 font-bold">Specialization: </span>
            {isEdit ? (
              <input
                value={form.specialization}
                onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
                className="border rounded-md px-2 py-1 w-full"
              />
            ) : (
              userData.specialization
            )}
          </p>

          {/* Experience editable */}
          <p className="text-gray-500">
            <span className="text-gray-800 font-bold">Experience: </span>
            {isEdit ? (
              <input
                type="number"
                min="0"
                value={form.year_of_experience}
                onChange={(e) => setForm((p) => ({ ...p, year_of_experience: e.target.value }))}
                className="border rounded-md px-2 py-1 w-20 text-center"
              />
            ) : (
              `${userData.year_of_experience} yrs`
            )}
          </p>
        </div>

        {/* Right column (contact + details) */}
        <div className="w-2/3 space-y-6">
          {/* Contact Info */}
          <section>
            <h3 className="text-[#199A8E] font-semibold text-sm uppercase mb-3">Contact Information</h3>
            <div className="space-y-3">
              <Field
                label="Email"
                value={form.email}
                isEdit={isEdit}
                onChange={(v) => setForm((p) => ({ ...p, email: v }))}
              />
              <Field
                label="Phone"
                value={form.phone_number}
                isEdit={isEdit}
                onChange={(v) => setForm((p) => ({ ...p, phone_number: v }))}
              />
            </div>
          </section>

          {/* Basic Info */}
          <section>
            <h3 className="text-[#199A8E] font-semibold text-sm uppercase mb-3">Basic Information</h3>
            <div className="space-y-3">
              {isEdit ? (
                <select
                  value={form.gender}
                  onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
                  className="border rounded-md px-3 py-2 w-full focus:ring-2 focus:ring-[#199A8E]"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              ) : (
                <p>{userData.gender}</p>
              )}

              <Field
                label="Age"
                value={form.age}
                isEdit={isEdit}
                onChange={(v) => setForm((p) => ({ ...p, age: v }))}
              />
            </div>
          </section>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-4 mt-6">
        {!isEdit ? (
          <button
            onClick={startEdit}
            className="px-6 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95 hover:opacity-90"
          >
            Edit Profile
          </button>
        ) : (
          <>
            <button
              onClick={() => setIsEdit(false)}
              className="px-6 py-2 bg-gradient-to-r from-gray-400 to-gray-500 text-white font-semibold text-lg rounded-full shadow-md hover:from-gray-500 hover:to-gray-600 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-gray-300 active:scale-95 hover:opacity-90"
            >
              Cancel
            </button>
            <button
              onClick={save}
              className="px-6 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold text-lg rounded-full shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95 hover:opacity-90"
            >
              Save Changes
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default DoctorProfile;

// Field component
const Field = ({ label, value, isEdit, onChange }) => (
  <div>
    <p className="text-xs font-semibold text-gray-500">{label}</p>
    {isEdit ? (
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border rounded-md px-3 py-2 w-full focus:ring-2 focus:ring-[#199A8E]"
      />
    ) : (
      <p className="text-gray-700">{value || "—"}</p>
    )}
  </div>
);
