import React, { useEffect, useRef, useState, useContext } from "react";
import { Mic, StopCircle, Upload } from "lucide-react";
import axios from "axios";
import { AppContext } from "../context/AppContext";

export default function Consultation({ appointment, onBack }) {
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL, setAudioURL] = useState(null);
  const [transcribing, setTranscribing] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [transcription, setTranscription] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [RxComponent, setRxComponent] = useState(null);
  const [uploadMode, setUploadMode] = useState(false); // New state for upload mode
  const [selectedFile, setSelectedFile] = useState(null); // New state for uploaded file
  const { API_BASE } = useContext(AppContext);

  const timerRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => {});
    }
    return () => clearInterval(timerRef.current);
  }, []);

  useEffect(() => {
    if (recording) timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    else clearInterval(timerRef.current);
  }, [recording]);

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });

      chunksRef.current = [];
      setAudioBlob(null);
      setAudioURL(null);
      setSelectedFile(null);
      setUploadMode(false);

      mr.ondataavailable = (e) => e.data && chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioURL(url);
        if (audioRef.current) {
          audioRef.current.src = url;
          audioRef.current.load();
        }
      };

      mr.start();
      setMediaRecorder(mr);
      setRecording(true);
      setElapsed(0);
      setTranscription(null);
    } catch (err) {
      alert("Microphone denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
      try {
        mediaRecorder.stream.getTracks().forEach((t) => t.stop());
      } catch (e) {}
      setRecording(false);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    // Check if file is audio
    if (!file.type.startsWith('audio/')) {
      alert("Please upload an audio file");
      return;
    }

    // Stop recording if active
    if (recording) {
      stopRecording();
    }

    setSelectedFile(file);
    setUploadMode(true);
    
    // Create object URL for preview
    const url = URL.createObjectURL(file);
    setAudioURL(url);
    setAudioBlob(file);
    setTranscription(null);
    
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.load();
    }
  };

  const uploadAndTranscribe = async () => {
    let blobToUpload = audioBlob;
    
    if (uploadMode && selectedFile) {
      // Use the uploaded file directly
      blobToUpload = selectedFile;
    } else if (!audioBlob && !selectedFile) {
      return alert("No recording or uploaded file found.");
    }

    setTranscribing(true);

    const form = new FormData();
    form.append("audio", blobToUpload, uploadMode ? selectedFile.name : "recording.webm");
    form.append("appointment_id", appointment.id);

    try {
      const res = await axios.post(`${API_BASE}/api/transcribe`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setTranscription(res.data.transcription || res.data.Transcription || null);
    } catch (err) {
      alert("Transcription failed: " + (err.response?.data?.error || err.message));
    } finally {
      setTranscribing(false);
    }
  };

  const generatePrescription = async () => {
    setPredicting(true);
    try {
      const res = await axios.post(`${API_BASE}/api/predict-transcription`, {
        appointment_id: appointment.id,
      });
      const data = res.data;
      if (!data) return alert("No prediction data.");

      // Import Rx component dynamically
      const RxModule = await import("./Rx");
      const RxComponent = RxModule.default;
      
      setRxComponent(
        <RxComponent 
          appointment={appointment} 
          prescriptionData={data}
          onBack={() => setRxComponent(null)}
        />
      );
    } catch (err) {
      alert("Prescription generation failed: " + (err.response?.data?.error || err.message));
    } finally {
      setPredicting(false);
    }
  };

  const resetAll = () => {
    chunksRef.current = [];
    if (audioURL) URL.revokeObjectURL(audioURL);
    setAudioBlob(null);
    setAudioURL(null);
    setSelectedFile(null);
    setTranscription(null);
    setElapsed(0);
    setUploadMode(false);
    setRecording(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Render Rx component if it's set
  if (RxComponent) {
    return RxComponent;
  }

  return (
    <div className="w-full max-w-6xl ml-20 bg-white rounded-2xl shadow-lg p-6 grid grid-cols-2 gap-6">
      <div className="p-6 rounded-xl border border-neutral-100">
        <div className="inline-flex items-center gap-3 mb-4">
          <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-sm">
            Consultation Ongoing
          </span>
        </div>
        <h2 className="text-3xl font-semibold mb-1">{appointment.doctor_name}</h2>
        <p className="text-sm text-neutral-500 mb-6">MBBS - {appointment.doctor_specialization}</p>

        <div className="flex flex-col items-center">
          <div className="w-40 h-40 bg-teal-700 rounded-full overflow-hidden mb-4">
            <img src={appointment.doctor_picture} alt={appointment.doctor_name} className="w-full h-full object-cover" />
          </div>

          {/* Mode Selection Buttons */}
          <div className="flex gap-3 mb-4">
            <button
              onClick={() => {
                setUploadMode(false);
                startRecording();
              }}
              disabled={recording || uploadMode}
              className={`px-4 py-2 rounded-md flex items-center gap-2 ${!recording && !uploadMode ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'}`}
            >
              <Mic size={20} />
              Record Audio
            </button>
            
            <button
              onClick={() => {
                if (recording) stopRecording();
                fileInputRef.current?.click();
              }}
              disabled={uploadMode || recording}
              className={`px-4 py-2 rounded-md flex items-center gap-2 ${!uploadMode && !recording ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}
            >
              <Upload size={20} />
              Upload Audio
            </button>
            
            <input
              type="file"
              ref={fileInputRef}
              accept="audio/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {/* Recording/Upload Status */}
          <div className="flex items-center gap-6 mb-4">
            {recording ? (
              <button
                onClick={stopRecording}
                className="p-3 rounded-full shadow-md bg-red-600 text-white"
              >
                <StopCircle />
              </button>
            ) : null}
            
            <div>
              {audioURL ? (
                <audio ref={audioRef} controls src={audioURL} className="w-64" />
              ) : (
                <div className="text-gray-500 italic">No audio selected</div>
              )}
            </div>
          </div>

          {/* Status Information */}
          <div className="text-sm text-neutral-500 mb-2">
            {recording ? (
              <div>
                <span className="text-red-600">● Recording</span> - Duration: {formatTime(elapsed)}
              </div>
            ) : uploadMode ? (
              <div className="text-blue-600">
                File: {selectedFile?.name || "Uploaded audio"}
              </div>
            ) : (
              <div>Select recording or upload mode</div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={uploadAndTranscribe}
              disabled={transcribing || (!audioBlob && !selectedFile)}
              className="px-5 py-2 bg-teal-600 text-white rounded-md disabled:bg-gray-300"
            >
              {transcribing ? "Transcribing..." : "Send & Transcribe"}
            </button>
            
            <button
              onClick={resetAll}
              className="px-5 py-2 bg-gradient-to-r from-teal-700 to-emerald-600 text-white font-sm text-lg rounded-md shadow-md hover:from-teal-600 hover:to-emerald-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-emerald-300 active:scale-95"
            >
              Reset
            </button>
            
            <button 
              onClick={onBack} 
              className="px-5 py-2 bg-gray-500 text-white rounded-md"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 border rounded-xl">
        <h3 className="text-2xl font-bold mb-4">Transcription</h3>
        {transcription ? (
          <div>
            <div className="text-neutral-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg mb-4">
              {transcription}
            </div>
            <button 
              onClick={generatePrescription} 
              disabled={predicting}
              className="px-5 py-2 bg-emerald-600 text-white rounded-md disabled:bg-gray-300"
            >
              {predicting ? "Generating..." : "Generate Prescription"}
            </button>
          </div>
        ) : (
          <div className="text-gray-500 italic">
            {audioBlob || selectedFile ? 
              "Audio ready for transcription. Click 'Send & Transcribe' to process." : 
              "No audio yet. Record or upload audio to transcribe."}
          </div>
        )}
      </div>
    </div>
  );
}