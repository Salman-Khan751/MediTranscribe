import { useRef, useState, useContext, useEffect } from "react";
import { assets } from "../assets/assets";
import { AppContext } from "../context/AppContext";
import "./Prescription.css";
import axios from "axios";

const Prescription_doctor = ({ appointment, onBack }) => {
    const { API_BASE } = useContext(AppContext);
    const prescriptionRef = useRef(null);
    const [prescriptionDetail, setPrescriptionDetail] = useState(null);
    const [appointmentId, setAppointmentId] = useState(appointment || null);

    useEffect(() => {
        // If refreshed, load from localStorage
        if (!appointment) {
            const savedAppt = localStorage.getItem("selectedAppointment");
            if (savedAppt) {
                setAppointmentId(JSON.parse(savedAppt));
            }
        } else {
            setAppointmentId(appointment);
        }
    }, [appointment]);

    useEffect(() => {
        if (!appointmentId) return;
        axios
            .get(`${API_BASE}/prescriptions_doctor/${appointmentId}`)
            .then((res) => setPrescriptionDetail(res.data))
            .catch((err) => console.error("Failed to fetch prescription:", err));
    }, [appointmentId, API_BASE]);

    if (!prescriptionDetail) {
        return <p>Loading prescription...</p>;
    }
    return (
        <div className="prescription-wrapper">
            <div className="download-wrapper">
                {onBack && (
                    <button
                        onClick={() => {
                            localStorage.removeItem("pageState");
                            onBack();
                        }}
                        className="download-button back-button"
                    >
                        ← Back
                    </button>
                )}
            </div>
            <div className="prescription-container" ref={prescriptionRef}>
                <div className="prescription-header">
                    <div className="header-left">
                        <img
                            className="logo"
                            src={assets.prescription_logo}
                            alt="prescription"
                        />
                        <div>
                            <h1 className="title">Medical Prescription</h1>
                            <p className="subtitle">Valid Medical Document</p>
                        </div>
                    </div>
                    <div className="header-right">
                        <p>MR No: {prescriptionDetail.appointment?.mr_no || "N/A"}</p>
                        <p>Date: {prescriptionDetail.appointment?.date || "N/A"}</p>
                    </div>
                </div>

                <section className="section">
                    <h2 className="section-title">Patient Information</h2>
                    <div className="info-grid">
                        <InfoField label="Full Name" value={prescriptionDetail.patient?.name} />
                        <InfoField label="Age" value={prescriptionDetail.patient?.age} />
                        <InfoField label="Gender" value={prescriptionDetail.patient?.gender} />
                    </div>
                </section>

                <section className="section">
                    <h2 className="section-title">Medication Prescribed</h2>
                    <div className="table-wrapper">
                        {prescriptionDetail.prescriptions && prescriptionDetail.prescriptions.length > 0 ? (
                            <table className="prescription-table structured-table">
                                <thead>
                                    <tr>
                                        <th>Medication</th>
                                        <th>Strength</th>
                                        <th>Frequency</th>
                                        <th>Instructions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {prescriptionDetail.prescriptions.map((med, i) => (
                                        <tr key={med.id || i}>
                                            <td>{med.med || 'N/A'}</td>
                                            <td>{med.strength || 'N/A'}</td>
                                            <td>{med.frequency || 'N/A'}</td>
                                            <td>{med.dosage_instructions || 'N/A'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="no-medications">No medications prescribed.</p>
                        )}
                    </div>
                </section>
        
                <section className="section">
                    <h2 className="section-title">Recommended Tests</h2>

                    <div className="tests-table-wrapper">
                        <table className="tests-table">
                            <tbody>
                                {prescriptionDetail?.transcription?.recommended_test ? (
                                    Array.isArray(prescriptionDetail.transcription.recommended_test)
                                        ? prescriptionDetail.transcription.recommended_test.map((test, i) => (
                                            <tr key={i}>
                                                <td>◉ {test}</td>
                                            </tr>
                                        ))
                                        : prescriptionDetail.transcription.recommended_test
                                            .split(".")
                                            .map(t => t.trim())
                                            .filter(t => t.length > 0)
                                            .map((test, i) => (
                                                <tr key={i}>
                                                    <td>◉  {test}</td>
                                                </tr>
                                            ))
                                ) : (
                                    <tr>
                                        <td>No tests recommended.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>



                <section className="section">
                    <h2 className="section-title">Vitals, History, Symptoms, Diagnosis & Clinical Notes</h2>
                    <div className="notes-box">

                        {/* Vitals table */}
                        <h3>Vitals</h3>
                        {prescriptionDetail.vitals ? (
                            <table className="notes-table small">
                                <thead>
                                    <tr>
                                        <th>Blood Pressure</th>
                                        <th>Temperature</th>
                                        <th>Weight</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>{(prescriptionDetail.vitals.bp_systolic || "N/A")} / {(prescriptionDetail.vitals.bp_diastolic || "N/A")} mmHg</td>
                                        <td>{prescriptionDetail.vitals.temperature ? `${prescriptionDetail.vitals.temperature} °F` : "N/A"}</td>
                                        <td>{prescriptionDetail.vitals.weight ? `${prescriptionDetail.vitals.weight}` : "N/A"}</td>
                                    </tr>
                                </tbody>
                            </table>
                        ) : (
                            <p>No vitals recorded.</p>
                        )}

                        {/* Symptoms table */}
                        <h3>Symptoms & History</h3>
                        <table className="notes-table">

                            <tbody>
                                {prescriptionDetail.transcription?.symptoms?.length > 0 ? (
                                    prescriptionDetail.transcription.symptoms.map((sym, index) => (
                                        <tr key={sym.id || index}>
                                            <td>◉</td>
                                            <td>{sym.description}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={2} className="empty-row">No symptoms recorded</td></tr>
                                )}
                            </tbody>
                        </table>

                        {/* Diagnostics table */}
                        <h3>Diagnosis</h3>
                        <table className="notes-table">
                            <tbody>
                                <tr>
                                    <td>{prescriptionDetail.transcription?.diagnostics || "No diagnosis recorded"}</td>
                                </tr>
                            </tbody>
                        </table>

                        {/* Clinical notes table */}
                        <h3>Clinical Notes</h3>
                        <table className="notes-table">
                            <tbody>
                                <tr>
                                    <td>{prescriptionDetail.transcription?.clinical_notes || "No clinical notes"}</td>
                                </tr>
                            </tbody>
                        </table>                
                        {/* CPT */}
                        <h3>CPT Codes</h3>
                        <table className="notes-table">
                            <tbody>
                                <tr>
                                    <td>{prescriptionDetail.transcription?.cpt || "No CPT codes"}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="footer-section">
                    <div className="footer-grid">
                        <div>
                            <h3>Attending Physician</h3>
                            <p className="doctor">{prescriptionDetail.doctor?.name || "N/A"}</p>
                            <p className="doctor-info">{prescriptionDetail.doctor?.specialization || ""}</p>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

const InfoField = ({ label, value }) => (
    <div className="info-field">
        <p className="info-label">{label}</p>
        <p className="info-value">{value || "N/A"}</p>
    </div>
);

export default Prescription_doctor;
