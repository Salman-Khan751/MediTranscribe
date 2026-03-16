import { useRef, useState, useEffect, useContext } from "react";
import { assets } from "../assets/assets";
import { AppContext } from "../context/AppContext";
import "./Rx.css";
import axios from "axios";
import { toast } from "react-hot-toast";

const Rx = ({ appointment, prescriptionData, onBack }) => {
  const { API_BASE, userId } = useContext(AppContext);
  const prescriptionRef = useRef(null);
  const doc_ID = userId;

  const [prescriptionDetail, setPrescriptionDetail] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [previousDataLoaded, setPreviousDataLoaded] = useState(false);
  
  // Track edit counts for each section (Task 1)
  const [editCounts, setEditCounts] = useState({
    RX: 0,
    recommended_test: 0,
    diagnostics: 0,
    clinical_notes: 0,
    cpt: 0,
    symptoms: 0
  });
  
  // Track which sections have been edited (Task 1)
  const [editedSections, setEditedSections] = useState({
    RX: false,
    recommended_test: false,
    diagnostics: false,
    clinical_notes: false,
    cpt: false,
    symptoms: false
  });

  // Rating state (Task 2)
  const [ratings, setRatings] = useState({
    RX: 0,
    recommended_test: 0,
    diagnostics: 0,
    clinical_notes: 0,
    cpt: 0,
    symptoms: 0
  });
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingStats, setRatingStats] = useState(null);

  // Normalize incoming props into UI shape
  const normalizeIncoming = (data = {}, appt = {}) => {
    // Check if we have previous data in the response (Task 3)
    const hasPreviousData = data.contains_previous_data && data.previous_data;
    const previousData = data.previous_data || {};
    
    // Use previous data if available and applicable (Task 3)
    let medications = [];
    if (hasPreviousData && data.previous_data_available && previousData.medications && previousData.medications.length > 0) {
      // Use previous medications
      medications = previousData.medications.map((m, i) => ({
        med: m.med || "",
        strength: m.strength || "",
        frequency: m.frequency || "",
        dosage_instructions: m.dosage_instructions || "",
        id: m.id ?? i,
        isFromPrevious: true
      }));
    } else if (Array.isArray(data.medications) && data.medications.length) {
      medications = data.medications.map((m, i) => {
        if (typeof m === "string") return parseMedStringToObject(m);
        if (m && typeof m === "object") {
          return {
            med: m.med || m.name || "",
            strength: m.strength || "",
            frequency: m.frequency || "",
            dosage_instructions: m.dosage_instructions || "",
            id: m.id ?? i,
            isFromPrevious: m.isFromPrevious || false
          };
        }
        return { med: "", strength: "", frequency: "", dosage_instructions: "", id: i, isFromPrevious: false };
      });
    } else if (Array.isArray(data.RX) && data.RX.length) {
      medications = data.RX.map((m, i) => {
        if (typeof m === "string") return parseMedStringToObject(m);
        return {
          med: m.med || "",
          strength: m.strength || "",
          frequency: m.frequency || "",
          dosage_instructions: m.dosage_instructions || "",
          id: m.id ?? i,
          isFromPrevious: m.isFromPrevious || false
        };
      });
    } else if (typeof data.medications === "string" && data.medications.trim()) {
      medications = data.medications
        .split("\n")
        .map((m) => m.trim())
        .filter(Boolean)
        .map((s, i) => parseMedStringToObject(s));
    } else {
      medications = [];
    }

    const toArrayOfStrings = (v) => {
      if (!v && v !== "") return [];
      if (Array.isArray(v)) return v;
      if (typeof v === "string") {
        return v.split("\n").map((s) => s.trim()).filter(Boolean);
      }
      return [];
    };

    // Use previous symptoms if available (Task 3)
    let symptomArray = [];
    if (hasPreviousData && data.previous_data_available && previousData.symptoms && previousData.symptoms.length > 0) {
      symptomArray = previousData.symptoms.map((s, i) => ({ 
        id: i, 
        description: s,
        isFromPrevious: true 
      }));
    } else if (Array.isArray(data.symptoms) && data.symptoms.length) {
      symptomArray = data.symptoms.map((s, i) =>
        typeof s === "string" ? { id: i, description: s, isFromPrevious: false } : { 
          id: s.id ?? i, 
          description: s.description ?? "", 
          isFromPrevious: s.isFromPrevious || false 
        }
      );
    } else {
      symptomArray = toArrayOfStrings(data.symptoms || []).map((s, i) => ({ 
        id: i, 
        description: s, 
        isFromPrevious: false 
      }));
    }
    
    // Use previous recommended tests if available (Task 3)
    let recommendedTestsArray = [];
    if (hasPreviousData && data.previous_data_available && previousData.recommended_tests && previousData.recommended_tests.length > 0) {
      recommendedTestsArray = previousData.recommended_tests.map((test, i) => ({
        id: i,
        name: test.trim(),
        isFromPrevious: true
      }));
    } else {
      recommendedTestsArray = toArrayOfStrings(data.recommended_test || []).map((test, i) => ({
        id: i,
        name: test.trim(),
        isFromPrevious: false
      }));
    }

    // Use previous diagnostics if available (Task 3)
    let diagnosticsText = "";
    if (hasPreviousData && data.previous_data_available && previousData.diagnostics) {
      diagnosticsText = previousData.diagnostics;
    } else if (Array.isArray(data.diagnostics) && data.diagnostics.length > 0) {
      diagnosticsText = data.diagnostics.join("\n");
    } else if (typeof data.diagnostics === "string") {
      diagnosticsText = data.diagnostics;
    }

    // Convert other arrays for Task 1 edit functionality
    const diagnosticsArray = toArrayOfStrings(diagnosticsText || []).map((item, i) => ({
      id: i,
      description: item.trim()
    }));

    const clinicalNotesArray = toArrayOfStrings(data.clinical_notes || []).map((item, i) => ({
      id: i,
      description: item.trim()
    }));

    const cptArray = toArrayOfStrings(data.cpt || []).map((item, i) => ({
      id: i,
      code: item.trim()
    }));

    return {
      appointment: {
        id: appt?.id || data.appointment?.id,
        mr_no: appt?.mr_no || data.appointment?.mr_no,
        date: appt?.date || data.appointment?.date,
      },
      doctor: {
        name: appt?.doctor_name || data.doctor?.name || "",
        specialization: appt?.doctor_specialization || data.doctor?.specialization || "",
      },
      patient: {
        name: appt?.patient_name || data.patient?.name || "",
        age: appt?.patient_age || data.patient?.age || "",
        gender: appt?.gender || data.patient?.gender || "",
      },
      medications,
      recommended_tests: recommendedTestsArray,
      symptoms: symptomArray,
      diagnostics: diagnosticsArray,
      clinical_notes: clinicalNotesArray,
      cpt: cptArray,
      greeting: Array.isArray(data.greeting) ? data.greeting.join("\n") : data.greeting || "",
      question: Array.isArray(data.question) ? data.question.join("\n") : data.question || "",
      closing: Array.isArray(data.closing) ? data.closing.join("\n") : data.closing || "",
      contains_previous_data: data.contains_previous_data || false,
      previous_data_available: data.previous_data_available || false,
    };
  };

  const parseMedStringToObject = (s) => {
    if (!s || typeof s !== "string") return { med: "", strength: "", frequency: "", dosage_instructions: "" };
    const strengthMatch = s.match(/(\d+\s?(?:mg|g|mcg|μg|ml|units|IU|mg\/ml|mg\/kg))/i);
    const frequencyMatch = s.match(/\b(every\s+\d+\s+(?:hours?|hrs?|days?)|once\s+(?:daily|a day)|twice\s+(?:daily|a day)|TID|BID|q\d+h|daily|weekly|at bedtime)\b/i);
    const medName = s.split(strengthMatch ? strengthMatch[0] : (frequencyMatch ? frequencyMatch[0] : s))[0].replace(/[:\-–—]/g, "").trim();
    const strength = strengthMatch ? strengthMatch[0].trim() : "";
    const frequency = frequencyMatch ? frequencyMatch[0].trim() : "";
    let dosage = s;
    if (medName) dosage = dosage.replace(medName, "");
    if (strength) dosage = dosage.replace(strength, "");
    if (frequency) dosage = dosage.replace(frequency, "");
    dosage = dosage.replace(/[:\-–—]/g, "").trim();
    return {
      med: medName || s,
      strength,
      frequency,
      dosage_instructions: dosage,
      isFromPrevious: false
    };
  };

  // Fetch rating statistics (Task 2)
  const fetchRatingStats = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/get-rating-stats`);
      setRatingStats(response.data);
    } catch (error) {
      console.error("Failed to fetch rating stats:", error);
    }
  };

  // Increment edit count when a field is edited (Task 1)
  const incrementEditCount = (section) => {
    if (!isEditing) return;
    
    setEditCounts(prev => ({
      ...prev,
      [section]: prev[section] + 1
    }));
    
    setEditedSections(prev => ({
      ...prev,
      [section]: true
    }));
  };

  // Initialize state from props
  useEffect(() => {
    if (prescriptionData || appointment) {
      setLoading(true);
      const normalized = normalizeIncoming(prescriptionData || {}, appointment || {});
      setPrescriptionDetail(normalized);
      setEditedData(JSON.parse(JSON.stringify(normalized)));
      
      // Reset edit counts when loading new data (Task 1)
      setEditCounts({
        RX: 0,
        recommended_test: 0,
        diagnostics: 0,
        clinical_notes: 0,
        cpt: 0,
        symptoms: 0
      });
      
      setEditedSections({
        RX: false,
        recommended_test: false,
        diagnostics: false,
        clinical_notes: false,
        cpt: false,
        symptoms: false
      });
      
      // Check if previous data was loaded (Task 3)
      if (normalized.contains_previous_data && normalized.previous_data_available) {
        setPreviousDataLoaded(true);
        toast.success("Previous appointment data loaded automatically", {
          duration: 3000,
        });
      }
      
      // Fetch rating statistics (Task 2)
      fetchRatingStats();
      
      setLoading(false);
    }
  }, [prescriptionData, appointment]);

  if (loading) return <p>Loading prescription...</p>;
  if (!prescriptionDetail) return <p>No prescription data available.</p>;

  const currentData = isEditing ? editedData : prescriptionDetail;

  // Generic field updater
  const handleFieldChange = (section, field, value, idx = null) => {
    setEditedData((prev) => {
      if (!prev) return prev;
      const copy = JSON.parse(JSON.stringify(prev));

      if (section === "medications") {
        if (idx === null) {
          if (typeof value === "string") {
            copy.medications = value
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean)
              .map((s, i) => parseMedStringToObject(s));
          } else if (Array.isArray(value)) {
            copy.medications = value;
          }
        } else {
          if (!copy.medications[idx]) copy.medications[idx] = { med: "", strength: "", frequency: "", dosage_instructions: "", isFromPrevious: false };
          copy.medications[idx][field] = value;
        }
        incrementEditCount("RX");
        return copy;
      }

      if (section === "recommended_tests") {
        if (idx === null) {
          if (typeof value === "string") {
            copy.recommended_tests = value
              .split("\n")
              .map((test) => test.trim())
              .filter(Boolean)
              .map((name, i) => ({ id: i, name, isFromPrevious: false }));
          }
        } else {
          if (!copy.recommended_tests[idx]) copy.recommended_tests[idx] = { id: idx, name: "", isFromPrevious: false };
          copy.recommended_tests[idx].name = value;
        }
        incrementEditCount("recommended_test");
        return copy;
      }

      if (section === "symptoms") {
        if (idx === null) {
          if (typeof value === "string") {
            copy.symptoms = value
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((desc, idx) => ({ id: idx, description: desc, isFromPrevious: false }));
          }
        } else {
          if (!copy.symptoms[idx]) copy.symptoms[idx] = { id: idx, description: "", isFromPrevious: false };
          copy.symptoms[idx].description = value;
        }
        incrementEditCount("symptoms");
        return copy;
      }

      if (section === "diagnostics") {
        if (idx === null) {
          if (typeof value === "string") {
            copy.diagnostics = value
              .split("\n")
              .map((desc) => desc.trim())
              .filter(Boolean)
              .map((desc, idx) => ({ id: idx, description: desc }));
          }
        } else {
          if (!copy.diagnostics[idx]) copy.diagnostics[idx] = { id: idx, description: "" };
          copy.diagnostics[idx].description = value;
        }
        incrementEditCount("diagnostics");
        return copy;
      }

      if (section === "clinical_notes") {
        if (idx === null) {
          if (typeof value === "string") {
            copy.clinical_notes = value
              .split("\n")
              .map((desc) => desc.trim())
              .filter(Boolean)
              .map((desc, idx) => ({ id: idx, description: desc }));
          }
        } else {
          if (!copy.clinical_notes[idx]) copy.clinical_notes[idx] = { id: idx, description: "" };
          copy.clinical_notes[idx].description = value;
        }
        incrementEditCount("clinical_notes");
        return copy;
      }

      if (section === "cpt") {
        if (idx === null) {
          if (typeof value === "string") {
            copy.cpt = value
              .split("\n")
              .map((code) => code.trim())
              .filter(Boolean)
              .map((code, idx) => ({ id: idx, code }));
          }
        } else {
          if (!copy.cpt[idx]) copy.cpt[idx] = { id: idx, code: "" };
          copy.cpt[idx].code = value;
        }
        incrementEditCount("cpt");
        return copy;
      }

      if (section === "transcription") {
        if (field === "symptoms") {
          const arr = value
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
            .map((desc, idx) => ({ id: idx, description: desc, isFromPrevious: false }));
          copy.symptoms = arr;
          incrementEditCount("symptoms");
        } else {
          copy[field] = value;
        }
        return copy;
      }

      if (!copy[section]) copy[section] = {};
      copy[section][field] = value;
      return copy;
    });
  };

  // Add/Remove functions for each section (Task 1)
  const addMedicationRow = () => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.medications = copy.medications || [];
      copy.medications.push({ med: "", strength: "", frequency: "", dosage_instructions: "", isFromPrevious: false });
      return copy;
    });
    incrementEditCount("RX");
  };

  const removeMedicationRow = (idx) => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.medications = copy.medications || [];
      copy.medications.splice(idx, 1);
      return copy;
    });
    incrementEditCount("RX");
  };

  const addTestRow = () => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.recommended_tests = copy.recommended_tests || [];
      const newId = copy.recommended_tests.length > 0 ? Math.max(...copy.recommended_tests.map(t => t.id)) + 1 : 0;
      copy.recommended_tests.push({ id: newId, name: "", isFromPrevious: false });
      return copy;
    });
    incrementEditCount("recommended_test");
  };

  const removeTestRow = (idx) => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.recommended_tests = copy.recommended_tests || [];
      copy.recommended_tests.splice(idx, 1);
      return copy;
    });
    incrementEditCount("recommended_test");
  };

  const addSymptomRow = () => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.symptoms = copy.symptoms || [];
      const newId = copy.symptoms.length > 0 ? Math.max(...copy.symptoms.map(s => s.id)) + 1 : 0;
      copy.symptoms.push({ id: newId, description: "", isFromPrevious: false });
      return copy;
    });
    incrementEditCount("symptoms");
  };

  const removeSymptomRow = (idx) => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.symptoms = copy.symptoms || [];
      copy.symptoms.splice(idx, 1);
      return copy;
    });
    incrementEditCount("symptoms");
  };

  const addDiagnosticsRow = () => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.diagnostics = copy.diagnostics || [];
      const newId = copy.diagnostics.length > 0 ? Math.max(...copy.diagnostics.map(d => d.id)) + 1 : 0;
      copy.diagnostics.push({ id: newId, description: "" });
      return copy;
    });
    incrementEditCount("diagnostics");
  };

  const removeDiagnosticsRow = (idx) => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.diagnostics = copy.diagnostics || [];
      copy.diagnostics.splice(idx, 1);
      return copy;
    });
    incrementEditCount("diagnostics");
  };

  const addClinicalNotesRow = () => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.clinical_notes = copy.clinical_notes || [];
      const newId = copy.clinical_notes.length > 0 ? Math.max(...copy.clinical_notes.map(cn => cn.id)) + 1 : 0;
      copy.clinical_notes.push({ id: newId, description: "" });
      return copy;
    });
    incrementEditCount("clinical_notes");
  };

  const removeClinicalNotesRow = (idx) => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.clinical_notes = copy.clinical_notes || [];
      copy.clinical_notes.splice(idx, 1);
      return copy;
    });
    incrementEditCount("clinical_notes");
  };

  const addCptRow = () => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.cpt = copy.cpt || [];
      const newId = copy.cpt.length > 0 ? Math.max(...copy.cpt.map(c => c.id)) + 1 : 0;
      copy.cpt.push({ id: newId, code: "" });
      return copy;
    });
    incrementEditCount("cpt");
  };

  const removeCptRow = (idx) => {
    setEditedData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy.cpt = copy.cpt || [];
      copy.cpt.splice(idx, 1);
      return copy;
    });
    incrementEditCount("cpt");
  };

  const handleEdit = () => {
    setEditedData(JSON.parse(JSON.stringify(prescriptionDetail)));
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (isSaving || !editedData) return;
    
    setIsSaving(true);

    try {
      const cleaned = JSON.parse(JSON.stringify(editedData));

      // Prepare medications
      if (!Array.isArray(cleaned.medications)) cleaned.medications = [];
      const medications = cleaned.medications
        .map((m) => {
          if (!m) return null;
          if (typeof m === "string") return parseMedStringToObject(m);
          return {
            med: (m.med || "").trim(),
            strength: (m.strength || "").trim(),
            frequency: (m.frequency || "").trim(),
            dosage_instructions: (m.dosage_instructions || "").trim(),
          };
        })
        .filter((m) => m && m.med);

      // Prepare other sections as strings or arrays
      const recommended_test = (cleaned.recommended_tests || []).map(t => t.name).filter(Boolean);
      const symptoms = (cleaned.symptoms || []).map(s => s.description).filter(Boolean);
      const diagnostics = (cleaned.diagnostics || []).map(d => d.description).filter(Boolean);
      const clinical_notes = (cleaned.clinical_notes || []).map(cn => cn.description).filter(Boolean);
      const cpt = (cleaned.cpt || []).map(c => c.code).filter(Boolean);

      const payload = {
        appointment_id: cleaned.appointment?.id || appointment?.id,
        doc_id: doc_ID,
        data: {
          medications: medications,
          recommended_test: recommended_test.length > 0 ? recommended_test.join("\n") : "",
          diagnostics: diagnostics.length > 0 ? diagnostics.join("\n") : "",
          clinical_notes: clinical_notes.length > 0 ? clinical_notes.join("\n") : "",
          cpt: cpt.length > 0 ? cpt.join("\n") : "",
          symptoms: symptoms.length > 0 ? symptoms.join("\n") : "",
        },
        edit_counts: editCounts,
        edit_sections: editedSections
      };

      const response = await axios.post(`${API_BASE}/api/save-prescription`, payload);
      
      setIsEditing(false);
      setPrescriptionDetail(JSON.parse(JSON.stringify(editedData)));
      toast.success("Prescription saved successfully!");
      
    } catch (err) {
      console.error("Failed to save prescription:", err);
      toast.error(`Failed to save prescription: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedData(JSON.parse(JSON.stringify(prescriptionDetail)));
    setIsEditing(false);
  };

  // Rating functions (Task 2)
  const handleRateClick = () => {
    setShowRatingModal(true);
  };

  const handleRatingChange = (section, value) => {
    setRatings(prev => ({
      ...prev,
      [section]: value
    }));
  };

  const handleSubmitRating = async () => {
    setIsSubmittingRating(true);
    try {
      const payload = {
        ratings: ratings,
        appointment_id: currentData.appointment?.id || appointment?.id
      };
      
      await axios.post(`${API_BASE}/api/submit-rating`, payload);
      
      toast.success("Rating submitted successfully!");
      setShowRatingModal(false);
      setRatings({
        RX: 0,
        recommended_test: 0,
        diagnostics: 0,
        clinical_notes: 0,
        cpt: 0,
        symptoms: 0
      });
      
      // Refresh rating stats
      fetchRatingStats();
    } catch (error) {
      console.error("Failed to submit rating:", error);
      toast.error("Failed to submit rating.");
    } finally {
      setIsSubmittingRating(false);
    }
  };

  // Function to fetch previous appointment data manually (Task 3)
  const fetchPreviousData = async () => {
    try {
      const response = await axios.post(`${API_BASE}/api/predict-transcription`, {
        appointment_id: appointment?.id
      });
      
      if (response.data && response.data.contains_previous_data && response.data.previous_data_available) {
        const normalized = normalizeIncoming(response.data, appointment || {});
        setPrescriptionDetail(normalized);
        setEditedData(JSON.parse(JSON.stringify(normalized)));
        setPreviousDataLoaded(true);
        toast.success("Previous appointment data loaded", {
          duration: 3000,
        });
      } else {
        toast.info("No previous appointment data found", {
          duration: 3000,
        });
      }
    } catch (error) {
      console.error("Error fetching previous data:", error);
      toast.error("Failed to fetch previous appointment data");
    }
  };

  const togglePrint = () => {
    const el = prescriptionRef.current;
    if (!el) return;
    el.classList.add("printing");
    window.print();
    setTimeout(() => el.classList.remove("printing"), 500);
  };

  // Rating Modal Component (Task 2)
  const RatingModal = () => {
    if (!showRatingModal) return null;

    const sections = [
      { key: "RX", label: "Medications", description: "Rate the accuracy of prescribed medications" },
      { key: "recommended_test", label: "Recommended Tests", description: "Rate the relevance of recommended tests" },
      { key: "diagnostics", label: "Diagnostics", description: "Rate the diagnostic accuracy" },
      { key: "clinical_notes", label: "Clinical Notes", description: "Rate the completeness of clinical notes" },
      { key: "cpt", label: "CPT Codes", description: "Rate the appropriateness of CPT codes" },
      { key: "symptoms", label: "Symptoms", description: "Rate the symptom documentation" },
    ];

    return (
      <div className="rating-modal-overlay">
        <div className="rating-modal">
          <div className="rating-modal-header">
            <h2>Rate Prescription Sections</h2>
            <button onClick={() => setShowRatingModal(false)} className="close-button">
              &times;
            </button>
          </div>
          
          <div className="rating-modal-content">
            <p className="rating-instructions">Please rate each section (1-5 stars):</p>
            
            {sections.map((section) => (
              <div key={section.key} className="rating-section">
                <div className="rating-section-header">
                  <h3>{section.label}</h3>
                  <p className="rating-description">{section.description}</p>
                </div>
                <div className="star-rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      className={`star-button ${ratings[section.key] >= star ? "active" : ""}`}
                      onClick={() => handleRatingChange(section.key, star)}
                    >
                      ★
                    </button>
                  ))}
                  <span className="rating-value">
                    {ratings[section.key] > 0 ? `${ratings[section.key]}/5` : "Not rated"}
                  </span>
                </div>
              </div>
            ))}
            
            <div className="rating-stats-preview">
              <h4>Current Statistics:</h4>
              {ratingStats ? (
                <div className="stats-grid">
                  {ratingStats.map((stat) => (
                    <div key={stat.Sections} className="stat-item">
                      <span className="stat-section">{stat.Sections}:</span>
                      <span className="stat-value">Avg: {stat.Average.toFixed(1)}/5</span>
                      <span className="stat-count">({stat.Doctor_rate} ratings)</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>Loading statistics...</p>
              )}
            </div>
          </div>
          
          <div className="rating-modal-footer">
            <button
              onClick={() => setShowRatingModal(false)}
              className="btn secondary"
              disabled={isSubmittingRating}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmitRating}
              className="btn primary"
              disabled={isSubmittingRating || Object.values(ratings).every(r => r === 0)}
            >
              {isSubmittingRating ? "Submitting..." : "Submit Rating"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="prescription-wrapper">
      <div className="prescription-container" ref={prescriptionRef}>
        <div className="prescription-header">
          <div className="header-left">
            <img className="logo" src={assets.prescription_logo} alt="prescription" />
            <div>
              <h1 className="title">Medical Prescription</h1>
              <p className="subtitle">Valid Medical Document</p>
            </div>
          </div>
          <div className="header-right">
            <p>MR No: {currentData.appointment?.mr_no || "N/A"}</p>
            <p>Date: {currentData.appointment?.date || "N/A"}</p>
          </div>
        </div>

        {/* Edit Counts Display (Task 1) */}
        {isEditing && (
          <div className="edit-counts-display">
            <h3>Edit Counts (This Session)</h3>
            <div className="edit-counts-grid">
              {Object.entries(editCounts).map(([section, count]) => (
                count > 0 && (
                  <div key={section} className="edit-count-item">
                    <span className="edit-count-section">{section}:</span>
                    <span className="edit-count-value">{count} edit{count !== 1 ? 's' : ''}</span>
                  </div>
                )
              ))}
            </div>
          </div>
        )}

        <section className="section">
          <h2 className="section-title">Patient Information</h2>
          <div className="info-grid">
            <InfoField label="Full Name" value={currentData.patient?.name} />
            <InfoField label="Age" value={currentData.patient?.age} />
            <InfoField label="Gender" value={currentData.patient?.gender} />
          </div>
        </section>

        <section className="section">
          <div className="section-header-with-button">
            <h2 className="section-title">Medication Prescribed</h2>
            {currentData.contains_previous_data && !previousDataLoaded && !isEditing && (
              <button 
                onClick={fetchPreviousData}
                className="btn small primary load-previous-btn"
              >
                Load Previous Medications
              </button>
            )}
          </div>

          <div className="meds-table-wrapper">
            <table className="meds-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Strength</th>
                  <th>Frequency</th>
                  <th>Dosage Instructions</th>
                  {isEditing && <th style={{ width: 80 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {isEditing ? (
                  (currentData.medications && currentData.medications.length > 0 ? currentData.medications : [{ med: "", strength: "", frequency: "", dosage_instructions: "", isFromPrevious: false }]).map(
                    (med, idx) => (
                      <tr key={idx} className={med.isFromPrevious ? "previous-data-row" : ""}>
                        <td>
                          <input
                            value={med.med || ""}
                            onChange={(e) => handleFieldChange("medications", "med", e.target.value, idx)}
                            className="editable-input"
                            placeholder="Medicine name"
                          />
                          {med.isFromPrevious && !isEditing && (
                            <span className="previous-badge">Previous</span>
                          )}
                        </td>
                        <td>
                          <input
                            value={med.strength || ""}
                            onChange={(e) => handleFieldChange("medications", "strength", e.target.value, idx)}
                            className="editable-input"
                            placeholder="e.g. 500 mg"
                          />
                        </td>
                        <td>
                          <input
                            value={med.frequency || ""}
                            onChange={(e) => handleFieldChange("medications", "frequency", e.target.value, idx)}
                            className="editable-input"
                            placeholder="e.g. Every 8 hours"
                          />
                        </td>
                        <td>
                          <input
                            value={med.dosage_instructions || ""}
                            onChange={(e) => handleFieldChange("medications", "dosage_instructions", e.target.value, idx)}
                            className="editable-input"
                            placeholder="Dosage directions"
                          />
                        </td>
                        <td>
                          <div className="row-actions">
                            <button onClick={() => removeMedicationRow(idx)} className="btn small red">
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )
                ) : currentData.medications && currentData.medications.length > 0 ? (
                  currentData.medications.map((m, i) => (
                    <tr key={i} className={m.isFromPrevious ? "previous-data-row" : ""}>
                      <td className="med-name">
                        {m.med || m}
                        {m.isFromPrevious && (
                          <span className="previous-badge">Previous</span>
                        )}
                      </td>
                      <td>{m.strength || "-"}</td>
                      <td>{m.frequency || "-"}</td>
                      <td>{m.dosage_instructions || "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={isEditing ? 5 : 4}>No medications prescribed.</td>
                  </tr>
                )}
              </tbody>
            </table>

            {isEditing && (
              <div className="med-actions">
                <button onClick={addMedicationRow} className="btn small primary">
                  + Add Medication
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="section">
          <div className="section-header-with-button">
            <h2 className="section-title">Recommended Tests</h2>
            {currentData.contains_previous_data && !previousDataLoaded && !isEditing && (
              <button 
                onClick={fetchPreviousData}
                className="btn small primary load-previous-btn"
              >
                Load Previous Tests
              </button>
            )}
          </div>
          <div className="tests-table-wrapper">
            <table className="tests-table">
              <thead>
                <tr>
                  <th>Test Name</th>
                  {isEditing && <th style={{ width: 80 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {isEditing ? (
                  (currentData.recommended_tests && currentData.recommended_tests.length > 0 ? currentData.recommended_tests : [{ id: 0, name: "", isFromPrevious: false }]).map(
                    (test, idx) => (
                      <tr key={test.id} className={test.isFromPrevious ? "previous-data-row" : ""}>
                        <td>
                          <input
                            value={test.name || ""}
                            onChange={(e) => handleFieldChange("recommended_tests", "name", e.target.value, idx)}
                            className="editable-input_Test"
                            placeholder="Enter test name"
                          />
                          {test.isFromPrevious && !isEditing && (
                            <span className="previous-badge">Previous</span>
                          )}
                        </td>
                        <td>
                          <div className="row-actions">
                            <button onClick={() => removeTestRow(idx)} className="btn small red">
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )
                ) : currentData.recommended_tests && currentData.recommended_tests.length > 0 ? (
                  currentData.recommended_tests.map((test, i) => (
                    <tr key={i} className={test.isFromPrevious ? "previous-data-row" : ""}>
                      <td>
                        ◉ {test.name || test}
                        {test.isFromPrevious && (
                          <span className="previous-badge">Previous</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={isEditing ? 2 : 1}>No tests recommended.</td>
                  </tr>
                )}
              </tbody>
            </table>

            {isEditing && (
              <div className="test-actions">
                <button onClick={addTestRow} className="btn small primary">
                  + Add Test
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="section">
          <h2 className="section-title">Symptoms, History, Diagnostics & Clinical Notes</h2>

          <div className="notes-table-wrapper">
            <table className="notes-table">
              <tbody>
                <tr>
                  <td className="notes-label">Symptoms & History</td>
                  <td className="notes-content">
                    {isEditing ? (
                      <textarea
                        value={currentData.symptoms ? currentData.symptoms.map((s) => s.description || s).join("\n") : ""}
                        onChange={(e) => handleFieldChange("transcription", "symptoms", e.target.value)}
                        className="editable-textarea"
                        rows="3"
                        placeholder="Enter symptoms, one per line..."
                      />
                    ) : currentData.symptoms && currentData.symptoms.length > 0 ? (
                      <ul className="symptom-list">
                        {currentData.symptoms.map((s, idx) => (
                          <li key={idx} className={s.isFromPrevious ? "previous-symptom" : ""}>
                            ◉ {s.description || s}
                            {s.isFromPrevious && (
                              <span className="previous-badge-small">Previous</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No symptoms recorded.</p>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="notes-label">Diagnostics</td>
                  <td className="notes-content">
                    {isEditing ? (
                      <textarea
                        value={currentData.diagnostics ? currentData.diagnostics.map((d) => d.description || d).join("\n") : ""}
                        onChange={(e) => handleFieldChange("transcription", "diagnostics", e.target.value)}
                        className="editable-textarea"
                        rows="3"
                        placeholder="diagnostics details..."
                      />
                    ) : (
                      <pre className={currentData.contains_previous_data && previousDataLoaded ? "previous-data-text" : ""}>
                        {currentData.diagnostics ? currentData.diagnostics.map((d) => d.description || d).join("\n") : "No diagnostics recorded"}
                        {currentData.contains_previous_data && previousDataLoaded && currentData.diagnostics && (
                          <span className="previous-badge-small">Previous</span>
                        )}
                      </pre>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="notes-label">Clinical Notes</td>
                  <td className="notes-content">
                    {isEditing ? (
                      <textarea
                        value={currentData.clinical_notes ? currentData.clinical_notes.map((cn) => cn.description || cn).join("\n") : ""}
                        onChange={(e) => handleFieldChange("transcription", "clinical_notes", e.target.value)}
                        className="editable-textarea"
                        rows="3"
                        placeholder="Clinical observations..."
                      />
                    ) : (
                      <pre>{currentData.clinical_notes ? currentData.clinical_notes.map((cn) => cn.description || cn).join("\n") : "No clinical notes"}</pre>
                    )}
                  </td>
                </tr>

                <tr>
                  <td className="notes-label">CPT</td>
                  <td className="notes-content">
                    {isEditing ? (
                      <textarea
                        value={currentData.cpt ? currentData.cpt.map((c) => c.code || c).join("\n") : ""}
                        onChange={(e) => handleFieldChange("transcription", "cpt", e.target.value)}
                        className="editable-textarea"
                        rows="2"
                        placeholder="CPT codes..."
                      />
                    ) : (
                      <pre>{currentData.cpt ? currentData.cpt.map((c) => c.code || c).join("\n") : "No CPT codes"}</pre>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="section">
          <h2 className="section-title">Conversation Context</h2>
          <div className="conversation-context">
            <div className="context-grid">
              <div className="context-item">
                <h3>Greeting</h3>
                {isEditing ? (
                  <textarea
                    value={currentData.greeting || ""}
                    onChange={(e) => setEditedData(prev => ({
                      ...prev,
                      greeting: e.target.value
                    }))}
                    className="editable-textarea"
                    rows="2"
                    placeholder="Greeting phrases..."
                  />
                ) : (
                  <pre className="context-text">{currentData.greeting || "No greetings recorded"}</pre>
                )}
              </div>

              <div className="context-item">
                <h3>Questions</h3>
                {isEditing ? (
                  <textarea
                    value={currentData.question || ""}
                    onChange={(e) => setEditedData(prev => ({
                      ...prev,
                      question: e.target.value
                    }))}
                    className="editable-textarea"
                    rows="2"
                    placeholder="Questions asked..."
                  />
                ) : (
                  <pre className="context-text">{currentData.question || "No questions recorded"}</pre>
                )}
              </div>

              <div className="context-item">
                <h3>Closing</h3>
                {isEditing ? (
                  <textarea
                    value={currentData.closing || ""}
                    onChange={(e) => setEditedData(prev => ({
                      ...prev,
                      closing: e.target.value
                    }))}
                    className="editable-textarea"
                    rows="2"
                    placeholder="Closing remarks..."
                  />
                ) : (
                  <pre className="context-text">{currentData.closing || "No closing remarks"}</pre>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="footer-section">
          <div className="footer-grid">
            <div>
              <h3>Attending Physician</h3>
              <p className="doctor">{currentData.doctor?.name}</p>
              <p className="doctor-info">{currentData.doctor?.specialization}</p>
            </div>
          </div>
        </section>
      </div>

      <div className="download-wrapper">
        <button onClick={onBack} className="px-5 py-2 bg-gray-500 text-white rounded-md">
          ← Back to Consultation
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`px-5 py-2 bg-green-600 text-white rounded-md ${isSaving ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          {isSaving ? "Saving..." : "Save Prescription"}
        </button>
        {isEditing ? (
          <>
            <button onClick={handleCancel} className="px-5 py-2 bg-gray-400 text-white rounded-md">
              Cancel
            </button>
          </>
        ) : (
          <>
            <button onClick={handleEdit} className="px-5 py-2 bg-blue-600 text-white rounded-md">
              Edit Prescription
            </button>
            <button onClick={togglePrint} className="px-5 py-2 bg-teal-600 text-white rounded-md">
              Print
            </button>
            <button onClick={handleRateClick} className="px-5 py-2 bg-purple-600 text-white rounded-md">
              Rate Us
            </button>
          </>
        )}
      </div>

      <RatingModal />
    </div>
  );
};

const InfoField = ({ label, value }) => (
  <div className="info-field">
    <p className="info-label">{label}</p>
    <p className="info-value">{value || "N/A"}</p>
  </div>
);

export default Rx;