from flask import Blueprint, request, jsonify
from Resources.db import get_db_connection
from flask_cors import CORS
import whisper
from datetime import datetime
import os

audio_to_text_bp= Blueprint('audio_to_text', __name__)

# Enable CORS for this Blueprint
CORS(audio_to_text_bp, resources={r"/*": {"origins": "*"}})

# Load Whisper model once
model = whisper.load_model("base")

# Folder to save audio files
AUDIO_FOLDER = os.path.join(os.getcwd(),"Audio")
os.makedirs(AUDIO_FOLDER, exist_ok=True)

# ============= ROUTE =============
@audio_to_text_bp.route("/api/transcribe", methods=["POST"])
def transcribe():
    try:
        if "audio" not in request.files:
            return jsonify({"error": "No audio file uploaded"}), 400

        audio_file = request.files["audio"]
        appointment_id = request.form.get("appointment_id")

        if not appointment_id:
            return jsonify({"error": "Missing appointment_id"}), 400

        # Generate a safe filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"appointment_{appointment_id}_{timestamp}.webm"
        save_path = os.path.join(AUDIO_FOLDER, filename)

        # Save audio permanently
        audio_file.save(save_path)

        # ===== Transcribe with Whisper =====
        result = model.transcribe(save_path, fp16=False)
        transcription_text = result["text"].strip()

        # ===== Insert into Database =====
        conn = get_db_connection()
        cursor = conn.cursor()

        # Insert audio record
        cursor.execute(
            "INSERT INTO Audio (appointment_id, file_path) VALUES (%s, %s)",
            (appointment_id, save_path)
        )
        audio_id = cursor.lastrowid

        # Insert transcription record
        cursor.execute(
            "INSERT INTO Transcription_Text (appointment_id, audio_id, Transcription) VALUES (%s, %s, %s)",
            (appointment_id, audio_id, transcription_text)
        )

        conn.commit()
        cursor.close()
        conn.close()

        return jsonify({
            "message": "Transcription successful",
            "transcription": transcription_text,
            "audio_path": save_path,
            "audio_id": audio_id
        }), 200

    except Exception as e:
        print("Error during transcription:", e)
        return jsonify({"error": str(e)}), 500

