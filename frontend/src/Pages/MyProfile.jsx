import React, { useState } from "react";
import { assets } from "../assets/assets";

const MyProfile = () => {
  const [userData, setUserData] = useState({
    name: "Edward Vincent",
    image: assets.profile_pic,
    email: "richardjameswap@gmail.com",
    phone: "+1 123 456 7890",
    address: {
      line1: "57th Cross, Richmond",
      line2: "Circle, Church Road, London",
    },
    gender: "Male",
    dob: "2000-01-20",
  });

  const [isEdit, setIsEdit] = useState(false);

  return (
    <div
      className="max-w-3xl mx-auto p-6 
    bg-white shadow-lg rounded-xl">
      {/* Profile Header */}
      <div
        className="flex items-center gap-6 mb-6">
        <img
          src={userData.image}
          alt="Profile"
          className="w-24 h-24 rounded-full 
          border-4 border-primary object-cover"
        />
        <div>
          {isEdit ? (
            <input
              type="text"
              value={userData.name}
              onChange={(e) =>
                setUserData((prev) => ({ ...prev, name: e.target.value }))
              }
              className="border border-gray-300 rounded px-3 py-2"
            />
          ) : (
            <h2
              className="text-2xl font-bold">{userData.name}</h2>
          )}
        </div>
      </div>

      <hr
        className="mb-6" />

      {/* Contact Information */}
      <div
        className="mb-6">
        <h3
          className="text-lg font-semibold mb-4">Contact Information</h3>

        <p
          className="text-sm font-medium">Email:</p>
        <p
          className="mb-2">{userData.email}</p>

        <p
          className="text-sm font-medium">Phone:</p>
        {isEdit ? (
          <input
            type="text"
            value={userData.phone}
            onChange={(e) =>
              setUserData((prev) => ({ ...prev, phone: e.target.value }))
            }
            className="border border-gray-300 rounded px-3 py-2 mb-2"
          />
        ) : (
          <p
            className="mb-2">{userData.phone}</p>
        )}

        <p
          className="text-sm font-medium">Address:</p>
        {isEdit ? (
          <>
            <input
              type="text"
              value={userData.address.line1}
              onChange={(e) =>
                setUserData((prev) => ({
                  ...prev,
                  address: { ...prev.address, line1: e.target.value },
                }))
              }
              className="border border-gray-300 rounded px-3 py-2 mb-2 w-full"
            />
            <input
              type="text"
              value={userData.address.line2}
              onChange={(e) =>
                setUserData((prev) => ({
                  ...prev,
                  address: { ...prev.address, line2: e.target.value },
                }))
              }
              className="border border-gray-300 rounded px-3 py-2 w-full"
            />
          </>
        ) : (
          <p>
            {userData.address.line1} <br /> {userData.address.line2}
          </p>
        )}
      </div>

      {/* Basic Information */}
      <div
        className="mb-6">
        <h3
          className="text-lg font-semibold mb-4">Basic Information</h3>

        <p
          className="text-sm font-medium">Gender:</p>
        {isEdit ? (
          <select
            value={userData.gender}
            onChange={(e) =>
              setUserData((prev) => ({ ...prev, gender: e.target.value }))
            }
            className="border border-gray-300 rounded px-3 py-2 mb-2"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        ) : (
          <p
            className="mb-2">{userData.gender}</p>
        )}

        <p
          className="text-sm font-medium">Birthday:</p>
        {isEdit ? (
          <input
            type="date"
            value={userData.dob}
            onChange={(e) =>
              setUserData((prev) => ({ ...prev, dob: e.target.value }))
            }
            className="border border-gray-300 rounded px-3 py-2"
          />
        ) : (
          <p>{userData.dob}</p>
        )}
      </div>

      {/* Buttons */}
      <div
        className="flex justify-end gap-4">
        {isEdit ? (
          <button
            onClick={() => setIsEdit(false)}
            className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-primary"
          >
            Save Information
          </button>
        ) : (
          <button
            onClick={() => setIsEdit(true)}
            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-red-500"
          >
            Edit
          </button>
        )}
      </div>
    </div>
  );
};

export default MyProfile;
