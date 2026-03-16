import { useState, useEffect } from "react";
import Prescription from "../Components/Prescription";

const AppointmentDetail = ({ appointment, onBack }) => {
  const [showPrescription, setShowPrescription] = useState(false);
  const [prescriptionAppointment, setPrescriptionAppointment] = useState(null);

  useEffect(() => {
    //  Restore if user refreshed while on Prescription page
    const savedPage = localStorage.getItem("pageState");
    const savedAppt = localStorage.getItem("selectedAppointment");
    if (savedPage === "prescription" && savedAppt) {
      setShowPrescription(true);
      setPrescriptionAppointment(JSON.parse(savedAppt));
    }
  }, []);

  const onShowPrescription = (apptId) => {
    localStorage.setItem("selectedAppointment", JSON.stringify(apptId));
    localStorage.setItem("pageState", "prescription");
    setPrescriptionAppointment(apptId);
    setShowPrescription(true);
  };

  if (showPrescription && prescriptionAppointment) {
    return (
      <Prescription
        appointment={prescriptionAppointment}
        onBack={() => {
          setShowPrescription(false);
          setPrescriptionAppointment(null);
          localStorage.removeItem("pageState"); // clear when going back
        }}
      />
    );
  }

  if (!appointment) return null;

  return (
    <div className="w-[900px] p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">
        Appointment Detail
      </h2>
      <div
        className="w-auto bg-white rounded-lg shadow-sm 
        flex flex-col sm:flex-row items-center sm:items-start p-5 gap-5 shadow-primary"
      >
        <img
          src={appointment.doctor_picture}
          alt="Doctor"
          className="w-28 h-28 rounded-md object-cover border"
        />

        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-800">
            {appointment.doctor_name}
          </h3>
          <p className="text-sm text-gray-500">
            {appointment.doctor_specialization}
          </p>

          <p className="mt-3 text-sm text-gray-700 font-medium">Patient:</p>
          <p className="text-sm text-gray-600">{appointment.patient_name}</p>

          <p className="mt-3 text-sm text-gray-700 font-medium">
            Date & Time:{" "}
            <span className="font-normal text-gray-600">
              {appointment.date} & {appointment.time}
            </span>
          </p>
          <p>Appointment ID: {appointment.id}</p>
        </div>

        <div className="mt-4 sm:mt-0 flex flex-col gap-5">
          <button
            onClick={() => {
              localStorage.removeItem("selectedAppointment");
              localStorage.removeItem("pageState");
              onBack();
            }}
            className="px-4 py-2 text-sm border rounded-md bg-white hover:bg-gray-100"
          >
            ← Back
          </button>

          <button
            onClick={() => onShowPrescription(appointment.id)}
            className="px-4 py-2 text-sm border rounded-md bg-white hover:bg-primary hover:text-white"
          >
            Check Prescription
          </button>
        </div>
      </div>
    </div>
  );
};

export default AppointmentDetail;
