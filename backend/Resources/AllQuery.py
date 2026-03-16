                        # For Test data

# from flask import Blueprint, jsonify, request
# from Resources.db import get_db_connection
# from datetime import datetime
# from faster_whisper import WhisperModel
# import os, re, tempfile, warnings
# from werkzeug.utils import secure_filename

# warnings.filterwarnings("ignore")

# AllQuery_bp = Blueprint("AllQuery", __name__)

# # ==========================================================
# # Whisper Model
# # ==========================================================
# model = WhisperModel(
#     "large-v2",
#     device="cpu",
#     compute_type="int8"
# )

# AUDIO_FOLDER = os.path.join(os.getcwd(), "Audio")
# os.makedirs(AUDIO_FOLDER, exist_ok=True)

# # ==========================================================
# # 1️⃣ TRANSCRIBE
# # ==========================================================
# @AllQuery_bp.route("/api/transcribe/queary", methods=["POST"])
# def transcribe():
#     if "audio" not in request.files:
#         return jsonify({"error": "No audio uploaded"}), 400

#     appointment_id = request.form.get("appointment_id")
#     if not appointment_id:
#         return jsonify({"error": "Missing appointment_id"}), 400

#     audio = request.files["audio"]
#     filename = f"query_{appointment_id}_{datetime.now().strftime('%Y%m%d%H%M%S')}.webm"
#     path = os.path.join(AUDIO_FOLDER, filename)
#     audio.save(path)

#     segments, _ = model.transcribe(path)
#     text = " ".join(s.text for s in segments).strip()

#     return jsonify({
#         "success": True,
#         "transcription": text
#     }), 200


# # ==========================================================
# # 2️⃣ EXECUTE QUERY
# # ==========================================================
# @AllQuery_bp.route("/api/execute/queary", methods=["POST"])
# def execute_queary():
#     data = request.get_json()
#     appointment_id = data.get("appointment_id")
#     query_text = data.get("transcription", "").strip()

#     if not appointment_id or not query_text:
#         return jsonify({"error": "Missing data"}), 400

#     parsed = parse_query(query_text)
#     if "error" in parsed:
#         return jsonify(parsed), 400

#     conn = get_db_connection()
#     cur = conn.cursor(dictionary=True)

#     # Get patient
#     cur.execute("SELECT patient_id FROM Appointment WHERE id=%s", (appointment_id,))
#     row = cur.fetchone()
#     if not row:
#         return jsonify({"error": "Appointment not found"}), 404

#     patient_id = row["patient_id"]

#     # ================= SQL (LIMIT GUARANTEED) =================
#     query = """
#         SELECT DISTINCT A.id, A.date
#         FROM Appointment A
#         JOIN RecommendedTest RT ON A.id = RT.appointment_id
#         WHERE A.patient_id = %s
#         AND RT.test_name LIKE %s
#         ORDER BY A.date DESC
#         LIMIT %s
#     """

#     cur.execute(query, (
#         patient_id,
#         f"%{parsed['test_name']}%",
#         parsed["value"]
#     ))

#     appointments = cur.fetchall()
#     results = []

#     for appt in appointments:
#         cur.execute("""
#             SELECT RT.id FROM RecommendedTest RT
#             WHERE RT.appointment_id=%s
#             AND RT.test_name LIKE %s
#             LIMIT 1
#         """, (appt["id"], f"%{parsed['test_name']}%"))

#         rt = cur.fetchone()
#         if not rt:
#             continue

#         cur.execute("""
#             SELECT parameter_name, value, unit, reference_range
#             FROM TestParameter
#             WHERE recommended_test_id=%s
#             AND parameter_name LIKE %s
#             LIMIT 1
#         """, (rt["id"], f"%{parsed['parameter']}%"))

#         param = cur.fetchone()
#         if not param:
#             continue

#         results.append({
#             "appointment_id": appt["id"],
#             "appointment_date": str(appt["date"]),
#             "parameter": param
#         })

#     conn.close()

#     return jsonify({
#         "success": True,
#         "query_params": parsed,
#         "test_data": results,
#         "summary": {
#             "requested": parsed["value"],
#             "returned": len(results)
#         }
#     }), 200


# # ==========================================================
# # 3️⃣ PARSER (FIXED & FINAL)
# # ==========================================================
# def parse_query(text):
#     text = text.lower()

#     # ---------- TEST ----------
#     if "cbc" in text or "blood test" in text:
#         test_name = "CBC"
#     else:
#         return {"error": "Test not identified"}

#     # ---------- PARAMETER ----------
#     if "wbc" in text:
#         parameter = "WBC"
#     elif "rbc" in text:
#         parameter = "RBC"
#     else:
#         return {"error": "Parameter not identified"}

#     # ---------- LIMIT (STRICT) ----------
#     value = 15

#     # if re.search(r"last\s+last\s+two", text):
#     #     value = 2
#     # if match := re.search(r"last\s+(\d+)", text):
#     #     value = int(match.group(1))
#     if match := re.search(r"last\s+(one|two|three|four|five)", text):
#         words = {"one":1,"two":2,"three":3,"four":4,"five":5}
#         value = words[match.group(1)]

#     # HARD SAFETY
#     value = max(1, min(value, 10))

#     return {
#         "test_name": test_name,
#         "parameter": parameter,
#         "value": value,
#         "raw_query": text
#     }


# # ==========================================================
# # 4️⃣ COMMAND ENDPOINT (VOICE)
# # ==========================================================
# @AllQuery_bp.route("/api/testreports/command", methods=["POST"])
# def command():
#     if "audio" not in request.files:
#         return jsonify({"error": "No audio"}), 400

#     audio = request.files["audio"]
#     appointment_id = request.form.get("appointment_id")

#     path = os.path.join(tempfile.gettempdir(), secure_filename(audio.filename))
#     audio.save(path)

#     segments, _ = model.transcribe(path)
#     text = " ".join(s.text for s in segments).strip()

#     os.remove(path)

#     return execute_queary_internal(text, appointment_id)


# def execute_queary_internal(text, appointment_id):
#     return execute_queary()

# =======================================================================
                            # For All data
from flask import Blueprint, jsonify, request
from Resources.db import get_db_connection
from datetime import datetime
# from faster_whisper import WhisperModel
import whisper
import os, re, tempfile, warnings
from werkzeug.utils import secure_filename

warnings.filterwarnings("ignore")

AllQuery_bp = Blueprint("AllQuery", __name__)

model = whisper.load_model("small")

AUDIO_FOLDER = os.path.join(os.getcwd(), "Audio")
os.makedirs(AUDIO_FOLDER, exist_ok=True)

# ==========================================================
# 1️ TRANSCRIBE
# ==========================================================
@AllQuery_bp.route("/api/transcribe/allqueary", methods=["POST"])
def transcribe():
    if "audio" not in request.files:
        return jsonify({"error": "No audio uploaded"}), 400

    appointment_id = request.form.get("appointment_id")
    if not appointment_id:
        return jsonify({"error": "Missing appointment_id"}), 400

    audio = request.files["audio"]
    filename = f"query_{appointment_id}_{datetime.now().strftime('%Y%m%d%H%M%S')}.webm"
    path = os.path.join(AUDIO_FOLDER, filename)
    audio.save(path)

    segments, _ = model.transcribe(path)
    text = " ".join(s.text for s in segments).strip()

    return jsonify({
        "success": True,
        "transcription": text
    }), 200

# ==========================================================
# 2️ EXECUTE QUERY
# ==========================================================
@AllQuery_bp.route("/api/execute/allqueary", methods=["POST"])
def execute_queary():
    data = request.get_json()
    appointment_id = data.get("appointment_id")
    query_text = data.get("transcription", "").strip()

    if not appointment_id or not query_text:
        return jsonify({"error": "Missing data"}), 400

    parsed = parse_query(query_text)
    if "error" in parsed:
        return jsonify(parsed), 400

    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # Get patient ID from current appointment
    cur.execute("SELECT patient_id FROM Appointment WHERE id=%s", (appointment_id,))
    row = cur.fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Appointment not found"}), 404

    patient_id = row["patient_id"]
    
    # ================= QUERY DATA BASED ON TYPE =================
    query_type = parsed.get("type", "")
    data_field = parsed.get("data_field", "")
    
    # Get appointments for the patient (ordered by most recent first)
    cur.execute("""
        SELECT id, date, time 
        FROM Appointment 
        WHERE patient_id = %s 
        ORDER BY date DESC, time DESC
    """, (patient_id,))
    
    all_appointments = cur.fetchall()
    
    # Take only the requested number of appointments
    requested_count = parsed.get("value", 1)
    appointments_to_query = all_appointments[:requested_count]
    
    results = []
    
    for appt in appointments_to_query:
        appt_id = appt["id"]
        
        if query_type == "prescription":
            # Get prescription data for this appointment
            cur.execute("""
                SELECT med, strength, frequency, dosage_instructions
                FROM Prescription
                WHERE appointment_id = %s
                ORDER BY created_at DESC
            """, (appt_id,))
            
            prescriptions = cur.fetchall()
            
            if prescriptions:
                results.append({
                    "appointment_id": appt_id,
                    "appointment_date": str(appt["date"]),
                    "appointment_time": str(appt["time"]),
                    "type": "prescription",
                    "data": {
                        "prescriptions": prescriptions,
                        "count": len(prescriptions)
                    }
                })
                
        elif query_type == "transcription":
            # Get transcription data for specific field
            field_name = data_field
            
            # Check which transcription field has data
            if field_name in ['recommended_test', 'diagnostics', 'clinical_notes', 'cpt', 'history']:
                cur.execute(f"""
                    SELECT {field_name}
                    FROM Transcription
                    WHERE appointment_id = %s
                    AND {field_name} IS NOT NULL 
                    AND TRIM({field_name}) != ''
                """, (appt_id,))
                
                transcription_data = cur.fetchall()
                
                if transcription_data:
                    results.append({
                        "appointment_id": appt_id,
                        "appointment_date": str(appt["date"]),
                        "appointment_time": str(appt["time"]),
                        "type": "transcription",
                        "field": data_field,
                        "data": transcription_data
                    })
            else:
                # If no specific field, check all transcription fields
                cur.execute("""
                    SELECT recommended_test, diagnostics, clinical_notes, cpt, history
                    FROM Transcription
                    WHERE appointment_id = %s
                """, (appt_id,))
                
                all_transcription = cur.fetchall()
                
                if all_transcription:
                    results.append({
                        "appointment_id": appt_id,
                        "appointment_date": str(appt["date"]),
                        "appointment_time": str(appt["time"]),
                        "type": "transcription",
                        "field": "all",
                        "data": all_transcription
                    })

    conn.close()

    return jsonify({
        "success": True,
        "query_params": parsed,
        "query_results": results,
        "summary": {
            "requested_appointments": parsed["value"],
            "returned_appointments": len(results),
            "query_type": query_type,
            "data_field": data_field if query_type == "transcription" else "prescriptions",
            "total_appointments_found": len(all_appointments)
        }
    }), 200

# ==========================================================
# 3️ IMPROVED PARSER
# ==========================================================
def parse_query(text):
    text = text.lower().strip()
    
    # ---------- DETERMINE QUERY TYPE ----------
    query_type = ""
    data_field = ""
    
    # Check for prescription/medicine queries
    medicine_keywords = [
        'medicine', 'medication', 'med', 'drug', 'prescription', 
        'pill', 'tablet', 'medicines', 'medications', 'prescriptions'
    ]
    
    # Check for compare queries
    is_compare_query = 'compare' in text
    
    for keyword in medicine_keywords:
        if keyword in text:
            query_type = "prescription"
            break
    
    # Check for transcription field queries
    if not query_type:
        if 'recommended test' in text or ('test' in text and 'recommended' not in text) or 'tests' in text:
            query_type = "transcription"
            data_field = "recommended_test"
        elif 'diagnostic' in text or 'diagnosis' in text or 'diagnoses' in text:
            query_type = "transcription"
            data_field = "diagnostics"
        elif 'clinical note' in text or ('note' in text and 'clinical' in text) or 'notes' in text:
            query_type = "transcription"
            data_field = "clinical_notes"
        elif 'cpt' in text or 'procedure' in text or 'code' in text:
            query_type = "transcription"
            data_field = "cpt"
        elif 'history' in text or 'medical history' in text:
            query_type = "transcription"
            data_field = "history"
    
    if not query_type:
        return {"error": "Query type not identified. Please mention 'medicine', 'test', 'diagnostics', 'notes', 'cpt', or 'history'"}
    
    # ---------- GET LIMIT COUNT ----------
    value = 1  # Default to last one
    
    # Check for specific numbers
    words_to_numbers = {
        'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'first': 1, 'second': 2, 'third': 3, 'fourth': 4, 'fifth': 5
    }
    
    # Check for "previous" or "last" which means last one
    if 'previous' in text and 'last' not in text:
        value = 1
    
    # Check for comparison queries (always compare with previous)
    if is_compare_query:
        value = 2  # Always compare last 2 for comparison
    
    # Check for word numbers (e.g., "last three", "two appointments")
    for word, num in words_to_numbers.items():
        if f'last {word}' in text or f'{word} appointment' in text or f'{word} appointments' in text:
            value = num
            break
    
    # Check for numeric values (e.g., "last 3", "previous 2")
    match = re.search(r'(?:last|previous|first)\s+(\d+)', text)
    if match:
        value = int(match.group(1))
    
    # Check for "so on" pattern
    if 'and so on' in text or 'so on' in text or 'all' in text:
        value = 10  # Maximum reasonable limit
    
    # Check for ordinal numbers (e.g., "last three")
    ordinal_match = re.search(r'last\s+(one|two|three|four|five|six|seven|eight|nine|ten)', text)
    if ordinal_match:
        value = words_to_numbers.get(ordinal_match.group(1), 1)
    
    # HARD SAFETY LIMIT
    value = max(1, min(value, 20))
    
    return {
        "type": query_type,
        "data_field": data_field,
        "value": value,
        "is_compare": is_compare_query,
        "raw_query": text
    }

# ==========================================================
# 4️ COMMAND ENDPOINT (VOICE)
# ==========================================================
@AllQuery_bp.route("/api/testreports/command", methods=["POST"])
def command():
    if "audio" not in request.files:
        return jsonify({"error": "No audio"}), 400

    audio = request.files["audio"]
    appointment_id = request.form.get("appointment_id")

    if not appointment_id:
        return jsonify({"error": "Missing appointment_id"}), 400

    path = os.path.join(tempfile.gettempdir(), secure_filename(audio.filename))
    audio.save(path)

    segments, _ = model.transcribe(path)
    text = " ".join(s.text for s in segments).strip()

    os.remove(path)
    
    # Use the same logic as execute_queary
    data = {
        "appointment_id": appointment_id,
        "transcription": text
    }
    
    # Call the execute_queary function logic
    parsed = parse_query(text)
    if "error" in parsed:
        return jsonify(parsed), 400

    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # Get patient ID from current appointment
    cur.execute("SELECT patient_id FROM Appointment WHERE id=%s", (appointment_id,))
    row = cur.fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Appointment not found"}), 404

    patient_id = row["patient_id"]
    
    # ================= QUERY DATA BASED ON TYPE =================
    query_type = parsed.get("type", "")
    data_field = parsed.get("data_field", "")
    
    # Get appointments for the patient (ordered by most recent first)
    cur.execute("""
        SELECT id, date, time 
        FROM Appointment 
        WHERE patient_id = %s 
        ORDER BY date DESC, time DESC
    """, (patient_id,))
    
    all_appointments = cur.fetchall()
    
    # Take only the requested number of appointments
    requested_count = parsed.get("value", 1)
    appointments_to_query = all_appointments[:requested_count]
    
    results = []
    
    for appt in appointments_to_query:
        appt_id = appt["id"]
        
        if query_type == "prescription":
            cur.execute("""
                SELECT med, strength, frequency, dosage_instructions
                FROM Prescription
                WHERE appointment_id = %s
                ORDER BY created_at DESC
            """, (appt_id,))
            
            prescriptions = cur.fetchall()
            
            if prescriptions:
                results.append({
                    "appointment_id": appt_id,
                    "appointment_date": str(appt["date"]),
                    "appointment_time": str(appt["time"]),
                    "type": "prescription",
                    "data": {
                        "prescriptions": prescriptions,
                        "count": len(prescriptions)
                    }
                })
                
        elif query_type == "transcription":
            field_name = data_field
            
            if field_name in ['recommended_test', 'diagnostics', 'clinical_notes', 'cpt', 'history']:
                cur.execute(f"""
                    SELECT {field_name}
                    FROM Transcription
                    WHERE appointment_id = %s
                    AND {field_name} IS NOT NULL 
                    AND TRIM({field_name}) != ''
                """, (appt_id,))
                
                transcription_data = cur.fetchall()
                
                if transcription_data:
                    results.append({
                        "appointment_id": appt_id,
                        "appointment_date": str(appt["date"]),
                        "appointment_time": str(appt["time"]),
                        "type": "transcription",
                        "field": data_field,
                        "data": transcription_data
                    })

    conn.close()

    return jsonify({
        "success": True,
        "query_params": parsed,
        "query_results": results,
        "summary": {
            "requested_appointments": parsed["value"],
            "returned_appointments": len(results),
            "query_type": query_type,
            "data_field": data_field if query_type == "transcription" else "prescriptions",
            "total_appointments_found": len(all_appointments)
        }
    }), 200