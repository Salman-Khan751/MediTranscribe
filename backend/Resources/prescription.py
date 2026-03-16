from flask import Blueprint, jsonify
from Resources.db import get_db_connection
from datetime import date, datetime

prescription_bp = Blueprint('prescription', __name__)
# prescriptions_user
@prescription_bp.route("/prescriptions/<int:appointment_id>", methods=["GET"])
def get_prescriptions_user_details(appointment_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT 
            -- Appointment info
            a.id AS appointment_id,
            a.date,                    
            a.mr_no,

            -- Patient info
            pat.id AS patient_id,
            pat.name AS patient_name,
            pat.age AS patient_age,
            pat.gender AS patient_gender,

            -- Doctor info
            docUser.id AS doctor_id,
            docUser.name AS doctor_name,
            doc.specialization AS doctor_specialization,

            -- Vitals info
            v.id AS vital_id,
            v.BP_systolic,
            v.BP_diastolic,
            v.weight,
            v.temperature,

            -- Prescription info
            p.id AS prescription_id,
            p.med,
            p.strength,
            p.frequency,
            p.dosage_instructions,

            -- Transcription info
            t.id AS transcription_id,
            t.recommended_test,
            t.diagnostics,
            t.clinical_notes,            

            -- Symptom info
            s.id AS symptom_id,
            s.symptom_description
        FROM Appointment a
        JOIN User pat ON a.patient_id = pat.id
        JOIN User docUser ON a.doctor_id = docUser.id
        LEFT JOIN Doctor doc ON docUser.id = doc.id
        LEFT JOIN Vital v ON a.id = v.appointment_id
        LEFT JOIN Prescription p ON a.id = p.appointment_id
        LEFT JOIN Transcription t ON t.appointment_id = a.id
        LEFT JOIN Symptom s ON s.transcription_id = t.id
        WHERE a.id = %s
    """

    cursor.execute(query, (appointment_id,))
    rows = cursor.fetchall()
    cursor.close()
    conn.close()

    if not rows:
        return jsonify({"error": "Appointment not found"}), 404

    # Convert date to string
    for row in rows:
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")

    # Build base result
    first = rows[0]
    result = {
        "appointment": {
            "id": first["appointment_id"],
            "date": first.get("date"),            
            "mr_no": first.get("mr_no"),
        },
        "patient": {
            "id": first.get("patient_id"),
            "name": first.get("patient_name"),
            "age": first.get("patient_age"),
            "gender": first.get("patient_gender"),
        },
        "doctor": {
            "id": first.get("doctor_id"),
            "name": first.get("doctor_name"),
            "specialization": first.get("doctor_specialization"),
        },
        "vitals": None,
        "prescriptions": [],
        "transcription": None
    }

    # Vitals (if present in any row, take first)
    if first.get("vital_id"):
        result["vitals"] = {
            "id": first.get("vital_id"),
            "bp_systolic": first.get("BP_systolic"),
            "bp_diastolic": first.get("BP_diastolic"),
            "weight": first.get("weight"),
            "temperature": first.get("temperature"),
        }

    # Collect prescriptions (dedupe by prescription_id)
    seen_presc = set()
    for row in rows:
        pid = row.get("prescription_id")
        if pid and pid not in seen_presc:
            result["prescriptions"].append({
                "id": pid,
                "med": row.get("med"),
                "strength": row.get("strength"),
                "frequency": row.get("frequency"),
                "dosage_instructions": row.get("dosage_instructions"),
            })
            seen_presc.add(pid)

    # Transcription: take first transcription row if exists
    transcription_row = next((r for r in rows if r.get("transcription_id")), None)
    if transcription_row:
        result["transcription"] = {
            "id": transcription_row.get("transcription_id"),
            "recommended_test": transcription_row.get("recommended_test"),
            "diagnostics": transcription_row.get("diagnostics"),
            "clinical_notes": transcription_row.get("clinical_notes"),
            "cpt": transcription_row.get("cpt"),            
            "symptoms": []
        }

        # Gather unique symptoms for that transcription
        seen_symptom_ids = set()
        for row in rows:
            sid = row.get("symptom_id")
            if sid and sid not in seen_symptom_ids:
                result["transcription"]["symptoms"].append({
                    "id": sid,
                    "description": row.get("symptom_description")
                })
                seen_symptom_ids.add(sid)

    return jsonify(result)
# prescriptions_doctor
@prescription_bp.route("/prescriptions_doctor/<int:appointment_id>", methods=["GET"])
def get_prescriptions_doctor_details(appointment_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT 
            -- Appointment info
            a.id AS appointment_id,
            a.date,                    
            a.mr_no,

            -- Patient info
            pat.id AS patient_id,
            pat.name AS patient_name,
            pat.age AS patient_age,
            pat.gender AS patient_gender,

            -- Doctor info
            docUser.id AS doctor_id,
            docUser.name AS doctor_name,
            doc.specialization AS doctor_specialization,

            -- Vitals info
            v.id AS vital_id,
            v.BP_systolic,
            v.BP_diastolic,
            v.weight,
            v.temperature,

            -- Prescription info
            p.id AS prescription_id,
            p.med,
            p.strength,
            p.frequency,
            p.dosage_instructions,

            -- Transcription info
            t.id AS transcription_id,
            t.recommended_test,
            t.diagnostics,
            t.clinical_notes,
            t.cpt,            

            -- Symptom info
            s.id AS symptom_id,
            s.symptom_description
        FROM Appointment a
        JOIN User pat ON a.patient_id = pat.id
        JOIN User docUser ON a.doctor_id = docUser.id
        LEFT JOIN Doctor doc ON docUser.id = doc.id
        LEFT JOIN Vital v ON a.id = v.appointment_id
        LEFT JOIN Prescription p ON a.id = p.appointment_id
        LEFT JOIN Transcription t ON t.appointment_id = a.id
        LEFT JOIN Symptom s ON s.transcription_id = t.id
        WHERE a.id = %s
    """

    cursor.execute(query, (appointment_id,))
    rows = cursor.fetchall()
    cursor.close()
    conn.close()

    if not rows:
        return jsonify({"error": "Appointment not found"}), 404

    # Convert date to string
    for row in rows:
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")

    # Build base result
    first = rows[0]
    result = {
        "appointment": {
            "id": first["appointment_id"],
            "date": first.get("date"),            
            "mr_no": first.get("mr_no"),
        },
        "patient": {
            "id": first.get("patient_id"),
            "name": first.get("patient_name"),
            "age": first.get("patient_age"),
            "gender": first.get("patient_gender"),
        },
        "doctor": {
            "id": first.get("doctor_id"),
            "name": first.get("doctor_name"),
            "specialization": first.get("doctor_specialization"),
        },
        "vitals": None,
        "prescriptions": [],
        "transcription": None
    }

    # Vitals (if present in any row, take first)
    if first.get("vital_id"):
        result["vitals"] = {
            "id": first.get("vital_id"),
            "bp_systolic": first.get("BP_systolic"),
            "bp_diastolic": first.get("BP_diastolic"),
            "weight": first.get("weight"),
            "temperature": first.get("temperature"),
        }

    # Collect prescriptions (dedupe by prescription_id)
    seen_presc = set()
    for row in rows:
        pid = row.get("prescription_id")
        if pid and pid not in seen_presc:
            result["prescriptions"].append({
                "id": pid,
                "med": row.get("med"),
                "strength": row.get("strength"),
                "frequency": row.get("frequency"),
                "dosage_instructions": row.get("dosage_instructions"),
            })
            seen_presc.add(pid)

    # Transcription: take first transcription row if exists
    transcription_row = next((r for r in rows if r.get("transcription_id")), None)
    if transcription_row:
        result["transcription"] = {
            "id": transcription_row.get("transcription_id"),
            "recommended_test": transcription_row.get("recommended_test"),
            "diagnostics": transcription_row.get("diagnostics"),
            "clinical_notes": transcription_row.get("clinical_notes"),
            "cpt": transcription_row.get("cpt"),            
            "symptoms": []
        }

        # Gather unique symptoms for that transcription
        seen_symptom_ids = set()
        for row in rows:
            sid = row.get("symptom_id")
            if sid and sid not in seen_symptom_ids:
                result["transcription"]["symptoms"].append({
                    "id": sid,
                    "description": row.get("symptom_description")
                })
                seen_symptom_ids.add(sid)

    return jsonify(result)
# prescriptions_user
@prescription_bp.route("/prescriptions/show<int:appointment_id>", methods=["GET"])
def get_prescriptions_user(appointment_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT 
            -- Appointment info
            a.id AS appointment_id,
            a.date,                    
            a.mr_no,

            -- Patient info
            pat.id AS patient_id,
            pat.name AS patient_name,
            pat.age AS patient_age,
            pat.gender AS patient_gender,

            -- Doctor info
            docUser.id AS doctor_id,
            docUser.name AS doctor_name,
            doc.specialization AS doctor_specialization,

            -- Vitals info
            v.id AS vital_id,
            v.BP_systolic,
            v.BP_diastolic,
            v.weight,
            v.temperature,

            -- Prescription info
            p.id AS prescription_id,
            p.med,
            p.strength,
            p.frequency,
            p.dosage_instructions,

            -- Transcription info
            t.id AS transcription_id,
            t.recommended_test,
            t.diagnostics,
            t.clinical_notes,            

            -- Symptom info
            s.id AS symptom_id,
            s.symptom_description
        FROM Appointment a
        JOIN User pat ON a.patient_id = pat.id
        JOIN User docUser ON a.doctor_id = docUser.id
        LEFT JOIN Doctor doc ON docUser.id = doc.id
        LEFT JOIN Vital v ON a.id = v.appointment_id
        LEFT JOIN Prescription p ON a.id = p.appointment_id
        LEFT JOIN Transcription t ON t.appointment_id = a.id
        LEFT JOIN Symptom s ON s.transcription_id = t.id
        WHERE a.id = %s
    """

    cursor.execute(query, (appointment_id,))
    rows = cursor.fetchall()
    cursor.close()
    conn.close()

    if not rows:
        return jsonify({"error": "Appointment not found"}), 404

    # Convert date to string
    for row in rows:
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")

    # Build base result
    first = rows[0]
    result = {
        "appointment": {
            "id": first["appointment_id"],
            "date": first.get("date"),            
            "mr_no": first.get("mr_no"),
        },
        "patient": {
            "id": first.get("patient_id"),
            "name": first.get("patient_name"),
            "age": first.get("patient_age"),
            "gender": first.get("patient_gender"),
        },
        "doctor": {
            "id": first.get("doctor_id"),
            "name": first.get("doctor_name"),
            "specialization": first.get("doctor_specialization"),
        },
        "vitals": None,
        "prescriptions": [],
        "transcription": None
    }

    # Vitals (if present in any row, take first)
    if first.get("vital_id"):
        result["vitals"] = {
            "id": first.get("vital_id"),
            "bp_systolic": first.get("BP_systolic"),
            "bp_diastolic": first.get("BP_diastolic"),
            "weight": first.get("weight"),
            "temperature": first.get("temperature"),
        }

    # Collect prescriptions (dedupe by prescription_id)
    seen_presc = set()
    for row in rows:
        pid = row.get("prescription_id")
        if pid and pid not in seen_presc:
            result["prescriptions"].append({
                "id": pid,
                "med": row.get("med"),
                "strength": row.get("strength"),
                "frequency": row.get("frequency"),
                "dosage_instructions": row.get("dosage_instructions"),
            })
            seen_presc.add(pid)

    # Transcription: take first transcription row if exists
    transcription_row = next((r for r in rows if r.get("transcription_id")), None)
    if transcription_row:
        result["transcription"] = {
            "id": transcription_row.get("transcription_id"),
            "recommended_test": transcription_row.get("recommended_test"),
            "diagnostics": transcription_row.get("diagnostics"),
            "clinical_notes": transcription_row.get("clinical_notes"),
            "cpt": transcription_row.get("cpt"),            
            "symptoms": []
        }

        # Gather unique symptoms for that transcription
        seen_symptom_ids = set()
        for row in rows:
            sid = row.get("symptom_id")
            if sid and sid not in seen_symptom_ids:
                result["transcription"]["symptoms"].append({
                    "id": sid,
                    "description": row.get("symptom_description")
                })
                seen_symptom_ids.add(sid)

    return jsonify(result)

