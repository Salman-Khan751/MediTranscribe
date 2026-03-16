import React, { useEffect, useRef, useState, useContext } from "react";
import { Mic, StopCircle, Upload, Send, Loader2 } from "lucide-react";
import axios from "axios";
import { AppContext } from "../context/AppContext";

export default function Queary({ appointment, onBack }) {
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL, setAudioURL] = useState(null);
  const [transcribing, setTranscribing] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [transcription, setTranscription] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [RxComponent, setRxComponent] = useState(null);
  const [uploadMode, setUploadMode] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [textQuery, setTextQuery] = useState("");
  const [mode, setMode] = useState("voice");
  const { API_BASE } = useContext(AppContext);

  const timerRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (audioURL) URL.revokeObjectURL(audioURL);
    };
  }, [audioURL]);

  useEffect(() => {
    if (recording) {
      timerRef.current = setInterval(() => setElapsed(s => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
  }, [recording]);

  const formatTime = (s) => 
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });

      chunksRef.current = [];
      resetAudio();

      mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioURL(url);
        
        stream.getTracks().forEach(track => track.stop());
      };

      mr.start();
      setMediaRecorder(mr);
      setRecording(true);
      setElapsed(0);
      setTranscription("");
    } catch (err) {
      alert("Microphone access denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      setRecording(false);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
      alert("Please upload an audio file");
      return;
    }

    if (recording) stopRecording();

    resetAudio();
    
    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setUploadMode(true);
    setAudioURL(url);
    setAudioBlob(file);
    setTranscription("");
  };

  const resetAudio = () => {
    if (audioURL) URL.revokeObjectURL(audioURL);
    setAudioBlob(null);
    setAudioURL(null);
    setSelectedFile(null);
    setUploadMode(false);
    setTranscription("");
    setTextQuery("");
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadAndTranscribe = async () => {
    let blobToUpload = uploadMode ? selectedFile : audioBlob;
    
    if (!blobToUpload) {
      alert("No audio file available");
      return;
    }

    setTranscribing(true);

    const formData = new FormData();
    formData.append("audio", blobToUpload, uploadMode ? selectedFile.name : "recording.webm");
    formData.append("appointment_id", appointment.id);

    try {
      const res = await axios.post(`${API_BASE}/api/transcribe/queary`, formData);
      setTranscription(res.data.transcription || "");
    } catch (err) {
      alert(`Transcription failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setTranscribing(false);
    }
  };

  const executeQuery = async (queryText) => {
    if (!queryText.trim()) {
      alert("Please enter a query");
      return;
    }

    setPredicting(true);
    
    try {
      const res = await axios.post(`${API_BASE}/api/execute/queary`, {
        appointment_id: appointment.id,
        transcription: queryText,
      });

      if (!res.data.success) {
        throw new Error(res.data.error || "Query execution failed");
      }

      const { default: QuearyResult } = await import("./QuearyResult");
      
      setRxComponent(
        <QuearyResult 
          appointment={appointment} 
          queryData={res.data}
          queryText={queryText}
          onBack={() => setRxComponent(null)}
        />
      );
    } catch (err) {
      alert(`Query execution failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setPredicting(false);
    }
  };

  const handleTextQuerySubmit = () => {
    executeQuery(textQuery);
  };

  const handleVoiceQuerySubmit = () => {
    executeQuery(transcription);
  };

  const resetAll = () => {
    if (audioURL) URL.revokeObjectURL(audioURL);
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
    
    setRecording(false);
    setMediaRecorder(null);
    setAudioBlob(null);
    setAudioURL(null);
    setSelectedFile(null);
    setTranscription("");
    setTextQuery("");
    setElapsed(0);
    setUploadMode(false);
    setMode("voice");
    chunksRef.current = [];
  };

  if (RxComponent) return RxComponent;

  return (
    <div className="w-full max-w-6xl ml-20 bg-white rounded-2xl shadow-lg p-6 grid grid-cols-2 gap-6">
      {/* Left Column */}
      <div className="p-6 rounded-xl border border-neutral-100">
        <div className="inline-flex items-center gap-3 mb-4">
          <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-sm">
            Query System
          </span>
        </div>        
        <p className="text-sm text-neutral-500 mb-6">Record, upload audio, or type your query</p>

        {/* Mode Selection */}
        <div className="flex border-b mb-6">
          <button
            className={`px-4 py-2 font-medium ${mode === 'voice' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
            onClick={() => setMode('voice')}
          >
            Voice Query
          </button>
          <button
            className={`px-4 py-2 font-medium ${mode === 'text' ? 'border-b-2 border-green-500 text-green-600' : 'text-gray-500'}`}
            onClick={() => setMode('text')}
          >
            Text Query
          </button>
        </div>

        {mode === 'voice' ? (
          <div className="space-y-4">
            {/* Recording Controls */}
            <div className="flex gap-3">
              <button
                onClick={startRecording}
                disabled={recording}
                className={`px-4 py-2 rounded-md flex items-center gap-2 ${
                  recording ? 'bg-gray-200 text-gray-500' : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                <Mic size={20} />
                {recording ? 'Recording...' : 'Record Query'}
              </button>
              
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={recording}
                className="px-4 py-2 bg-blue-600 text-white rounded-md flex items-center gap-2 hover:bg-blue-700 disabled:bg-gray-200"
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

            {/* Audio Status */}
            <div className="space-y-3">
              {recording && (
                <div className="flex items-center gap-4">
                  <button
                    onClick={stopRecording}
                    className="p-3 rounded-full shadow-md bg-red-600 text-white hover:bg-red-700"
                  >
                    <StopCircle size={24} />
                  </button>
                  <div className="text-red-600 font-medium">
                    ● Recording ({formatTime(elapsed)})
                  </div>
                </div>
              )}

              {audioURL && (
                <div className="space-y-2">
                  <audio ref={audioRef} controls src={audioURL} className="w-full" />
                  <div className="text-sm text-gray-600">
                    {uploadMode ? `Uploaded: ${selectedFile?.name}` : 'Recorded audio'}
                  </div>
                </div>
              )}
            </div>

            {/* Transcribe Button */}
            {(audioBlob || selectedFile) && (
              <button
                onClick={uploadAndTranscribe}
                disabled={transcribing}
                className="w-full px-4 py-3 bg-teal-600 text-white rounded-md hover:bg-teal-700 disabled:bg-gray-300 flex items-center justify-center gap-2"
              >
                {transcribing ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Transcribing...
                  </>
                ) : (
                  'Transcribe Audio'
                )}
              </button>
            )}
          </div>
        ) : (
          /* Text Input Mode */
          <div className="space-y-4">
            <textarea
              value={textQuery}
              onChange={(e) => setTextQuery(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows="4"
              placeholder="Enter your medical query here..."
            />
            
            <button
              onClick={handleTextQuerySubmit}
              disabled={!textQuery.trim() || predicting}
              className="w-full px-4 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-300 flex items-center justify-center gap-2"
            >
              {predicting ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Processing...
                </>
              ) : (
                <>
                  <Send size={20} />
                  Execute Text Query
                </>
              )}
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 justify-center mt-8 pt-6 border-t">
          {mode === 'voice' && transcription && (
            <button
              onClick={handleVoiceQuerySubmit}
              disabled={predicting}
              className="px-5 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 disabled:bg-gray-300"
            >
              {predicting ? 'Executing...' : 'Execute Query'}
            </button>
          )}
          
          <button
            onClick={resetAll}
            className="px-5 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-md hover:from-teal-700 hover:to-emerald-700"
          >
            Reset
          </button>
          
          <button 
            onClick={onBack} 
            className="px-5 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            ← Back
          </button>
        </div>
      </div>

      {/* Right Column */}
      <div className="p-6 border rounded-xl">
        <h3 className="text-2xl font-bold mb-4">Query Transcription</h3>
        
        {transcription ? (
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg border">
              <p className="text-gray-700 whitespace-pre-wrap">{transcription}</p>
            </div>
            
            {mode === 'voice' && (
              <div className="text-sm text-gray-500">
                Click "Execute Query" to process this transcription
              </div>
            )}
          </div>
        ) : (
          <div className="text-gray-500 italic p-4 text-center">
            {mode === 'voice' 
              ? (audioBlob || selectedFile 
                  ? "Audio ready for transcription" 
                  : "No audio yet. Record or upload audio.")
              : "No query yet. Type your query above."
            }
          </div>
        )}
      </div>
    </div>
  );
}