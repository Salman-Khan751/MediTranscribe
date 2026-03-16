from flask import Blueprint, jsonify, request
from Resources.db import get_db_connection
from datetime import date, datetime, time, timedelta
from flask_cors import CORS
# from faster_whisper import WhisperModel
from collections import defaultdict
import whisper
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

import os
import warnings
warnings.filterwarnings("ignore", message=".*pkg_resources is deprecated.*")


Task_bp = Blueprint('Task', __name__)

#Task-1

# =========================
# API to fetch Edit table
# =========================
@Task_bp.route('/api/edit', methods=['GET'])
def get_edit_data():
    try:
        con = get_db_connection()
        cursor = con.cursor(dictionary=True)

        query = """
            SELECT 
                id,
                Section,
                sentence_count,
                count,
                Doctor_count,
                Average,
                last_doc_Id
            FROM Edit
            ORDER BY id ASC
        """
        cursor.execute(query)
        result = cursor.fetchall()

        final_data = []

        for row in result:
            final_data.append({
                "id": row["id"],
                "Section": row["Section"],
                "sentence_count": row.get("sentence_count", 0),
                "count": row.get("count", 0),
                "Doctor_count": row.get("Doctor_count", 0),
                "Average": float(row.get("Average", 0)),
                "last_doc_Id": row.get("last_doc_Id")
            })

        return jsonify(final_data)

    except Exception as e:
        print("Error:", e)
        return jsonify({"error": "Failed to fetch data"}), 500

    finally:
        if cursor:
            cursor.close()
        if con:
            con.close()


#Task-2

# ReceptionistSearchSimilarity page
# get all patient only one which appointment is completed
@Task_bp.route("/patient/all", methods=["GET"])
def get_patient_all():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
       SELECT DISTINCT u.*
       FROM User u
       LEFT JOIN Appointment a ON u.id = a.patient_id
       WHERE u.profession = 'patient'
       AND a.id IS NOT NULL;
    """

    cursor.execute(query)
    results = cursor.fetchall()

    cursor.close()
    conn.close()
    return jsonify(results)

# get all Doctor only one which appointment is completed
@Task_bp.route("/Doctor/all", methods=["GET"])
def get_Doctor_all():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
      SELECT DISTINCT u.*
      FROM User u
      LEFT JOIN Appointment a ON u.id = a.doctor_id
      WHERE u.profession = 'Doctor'
      AND a.id IS NOT NULL;

    """

    cursor.execute(query)
    results = cursor.fetchall()

    cursor.close()
    conn.close()
    return jsonify(results)

# get by id of all new appointment which status is Active
@Task_bp.route('/api/patient/status_Completed_With_Same_Doctor/<int:doctor_id>/<int:patient_id>', methods=["GET"])
def get_all_status_completed_appointments(doctor_id,patient_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    SELECT 
	a.id,
    a.doctor_id,
    a.patient_id,    
    p.picture_path AS patient_picture,
    p.name AS patient_name,    
    a.date,
    a.time,
    a.status,    
    d.picture_path AS doctor_picture,
    d.name AS doctor_name
FROM Appointment a
JOIN User p ON a.patient_id = p.id
JOIN User d ON a.doctor_id = d.id
JOIN Doctor doc ON d.id = doc.id 
WHERE a.doctor_id = %s 
  AND a.patient_id= %s
  AND a.status = 'completed';
    """

    cursor.execute(query, (doctor_id,patient_id))
    results = cursor.fetchall()

    cursor.close()
    conn.close()

    #  Convert MySQL types into JSON serializable strings
    for row in results:
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")

        if isinstance(row.get("time"), time):
            row["time"] = row["time"].strftime("%H:%M:%S")
        elif isinstance(row.get("time"), timedelta):
            total_seconds = row["time"].seconds
            hours = total_seconds // 3600
            minutes = (total_seconds % 3600) // 60
            seconds = total_seconds % 60
            row["time"] = f"{hours:02}:{minutes:02}:{seconds:02}"

    return jsonify(results)

# =========================================================
# RX SIMILARITY – COMPARE PRESCRIPTIONS BY APPOINTMENTS
# =========================================================
@Task_bp.route('/api/prescriptions/appointment', methods=["GET"])
def compare_prescriptions():
    ids_param = request.args.get("ids")
    if not ids_param:
        return jsonify({"error": "Appointment IDs required"}), 400

    try:
        appointment_ids = [int(i.strip()) for i in ids_param.split(",")]
    except ValueError:
        return jsonify({"error": "Invalid appointment IDs"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # Correct IN clause handling for MySQL
    placeholders = ','.join(['%s'] * len(appointment_ids))
    query = f"""
        SELECT appointment_id, med, strength
        FROM Prescription
        WHERE appointment_id IN ({placeholders})
    """
    cursor.execute(query, appointment_ids)
    prescriptions = cursor.fetchall()

    cursor.close()
    conn.close()

    # Normalize medication name
    def normalize_med(name):
        return re.sub(r'[^a-z0-9]', '', name.lower())

    meds_map = defaultdict(lambda: {"med_name": "", "appointments": {}})

    for row in prescriptions:
        norm = normalize_med(row["med"])
        meds_map[norm]["med_name"] = row["med"]
        meds_map[norm]["appointments"][row["appointment_id"]] = {
            "med": row["med"],
            "strength": row["strength"]
        }

    # Build table rows
    rows = []
    for med in meds_map.values():
        row = {"apps": {}, "match": ""}
        matched_apps = []

        for idx, app_id in enumerate(appointment_ids):
            if app_id in med["appointments"]:
                m = med["appointments"][app_id]
                row["apps"][app_id] = f"{m['med']}, {m['strength']}"
                matched_apps.append(f"App {idx + 1}")
            else:
                row["apps"][app_id] = ""

        if len(matched_apps) > 1:
            row["match"] = ", ".join(matched_apps)

        rows.append(row)

    return jsonify({"appointments": appointment_ids, "rows": rows})


# Task 3

@Task_bp.route("/appointment/completed", methods=["GET"])
def get_pending_appointments():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)    

    query = """
    SELECT 
        p.picture_path AS patient_picture,
        p.name AS patient_name,                
        a.patient_id AS patient_id,   
        a.id,
        a.date,
        a.time,        
        d.picture_path AS doctor_picture,
        d.name AS doctor_name
    FROM Appointment a
    JOIN User p ON a.patient_id = p.id
    JOIN User d ON a.doctor_id = d.id
    WHERE a.status = 'completed' ORDER BY a.date DESC;
    """

    cursor.execute(query,)
    results = cursor.fetchall()

    cursor.close()
    conn.close()

    # Convert MySQL types into JSON serializable strings
    for row in results:
        # Convert DATE to string
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")

        # Convert TIME (could be timedelta or time) to string
        if isinstance(row.get("time"), time):
            row["time"] = row["time"].strftime("%H:%M:%S")
        elif isinstance(row.get("time"), timedelta):
            total_seconds = row["time"].seconds
            hours = total_seconds // 3600
            minutes = (total_seconds % 3600) // 60
            seconds = total_seconds % 60
            row["time"] = f"{hours:02}:{minutes:02}:{seconds:02}"

    return jsonify(results)


# =========================================================
# Cosine SIMILARITY
# =========================================================
@Task_bp.route("/api/Data/similarity", methods=["POST"])
def appointment_similarity():
    data = request.json
    appointment_ids = data.get("appointmentIds")

    if not appointment_ids or len(appointment_ids) != 2:
        return jsonify({"error": "Exactly two appointment IDs required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    placeholders = ",".join(["%s"] * 2)

    query = f"""
        SELECT 
            a.id AS appointment_id,
            t.recommended_test,
            t.diagnostics,
            t.clinical_notes,
            t.cpt,
            s.symptom_description
        FROM Appointment a
        LEFT JOIN Transcription t ON t.appointment_id = a.id
        LEFT JOIN Symptom s ON s.transcription_id = t.id
        WHERE a.id IN ({placeholders})
    """

    cursor.execute(query, appointment_ids)
    rows = cursor.fetchall()

    cursor.close()
    conn.close()

    # Map by appointment id
    data_map = {r["appointment_id"]: r for r in rows}

    sections = [
        "recommended_test",
        "diagnostics",
        "clinical_notes",
        "cpt",
        "symptom_description"
    ]

    def cosine_sim(text1, text2):
        if not text1 or not text2:
            return 0
        vectorizer = TfidfVectorizer(stop_words="english")
        tfidf = vectorizer.fit_transform([text1, text2])
        sim = cosine_similarity(tfidf[0:1], tfidf[1:2])[0][0]
        return round(sim * 100, 2)

    results = {}

    for section in sections:
        text1 = data_map[appointment_ids[0]].get(section, "") or ""
        text2 = data_map[appointment_ids[1]].get(section, "") or ""

        results[section] = {
            "app1_text": text1,
            "app2_text": text2,
            "similarity": cosine_sim(text1, text2)
        }

    return jsonify({
        "appointment_1": appointment_ids[0],
        "appointment_2": appointment_ids[1],
        "sections": results
    })


#Task-3

# =========================
# API to fetch Rating table
# =========================
@Task_bp.route('/api/rating', methods=['GET'])
def get_rating_data():
    try:
        con = get_db_connection()
        cursor = con.cursor(dictionary=True)

        query = """
            SELECT 
                id,
                Sections,
                Rating,                
                Doctor_rate,
                Average                
            FROM Rating            
        """
        cursor.execute(query)
        result = cursor.fetchall()

        final_data = []

        for row in result:
            final_data.append({
                "id": row["id"],
                "Sections": row["Sections"],
                "Rating": row.get("Rating", 0),                
                "Doctor_rate": row.get("Doctor_rate", 0),
                "Average": float(row.get("Average", 0))                
            })

        return jsonify(final_data)

    except Exception as e:
        print("Error:", e)
        return jsonify({"error": "Failed to fetch data"}), 500

    finally:
        if cursor:
            cursor.close()
        if con:
            con.close()
# ------------------------------------------------------------------------------------------------------            
# ==============================================================================================
# Number-1
# =========================================================
# Show All Test BY APPOINTMENTS
# =========================================================
# @Task_bp.route('/api/test/appointment', methods=["GET"])
# def get_test():
#     ids_param = request.args.get("ids")
#     if not ids_param:
#         return jsonify({"error": "Appointment IDs required"}), 400

#     try:
#         appointment_ids = [int(i.strip()) for i in ids_param.split(",")]
#     except ValueError:
#         return jsonify({"error": "Invalid appointment IDs"}), 400

#     conn = get_db_connection()
#     cursor = conn.cursor(dictionary=True)

#     # Fetch recommended tests for appointments
#     placeholders = ','.join(['%s'] * len(appointment_ids))
#     test_query = f"""
#         SELECT rt.id, rt.appointment_id, rt.patient_id, 
#                rt.receptionist_id, rt.test_name, rt.created_at
#         FROM RecommendedTest rt
#         WHERE rt.appointment_id IN ({placeholders})
#         ORDER BY rt.appointment_id, rt.created_at
#     """
#     cursor.execute(test_query, appointment_ids)
#     tests = cursor.fetchall()

#     # Fetch parameters for each test
#     test_details = []
#     for test in tests:
#         param_query = """
#             SELECT parameter_name, value, unit, reference_range
#             FROM TestParameter
#             WHERE recommended_test_id = %s
#             ORDER BY parameter_name
#         """
#         cursor.execute(param_query, (test['id'],))
#         parameters = cursor.fetchall()
        
#         test_details.append({
#             **test,
#             "parameters": parameters
#         })

#     cursor.close()
#     conn.close()

#     # Build comparison rows by parameter
#     all_parameters = set()
#     param_data = defaultdict(lambda: defaultdict(dict))

#     # Collect all unique parameters and their values per appointment
#     for test in test_details:
#         for param in test['parameters']:
#             param_name = param['parameter_name']
#             all_parameters.add(param_name)
#             param_data[param_name][test['appointment_id']] = {
#                 'value': param['value'],
#                 'unit': param['unit'],
#                 'reference_range': param['reference_range']
#             }

#     # Build rows for table comparison
#     rows = []
#     for param_name in sorted(all_parameters):
#         row = {
#             "parameter_name": param_name,
#             "apps": {},
#             "match": ""
#         }
        
#         # Check which appointments have this parameter
#         matching_apps = []
#         for idx, app_id in enumerate(appointment_ids):
#             if app_id in param_data[param_name]:
#                 row["apps"][app_id] = param_data[param_name][app_id]
#                 matching_apps.append(f"App {idx + 1}")
#             else:
#                 row["apps"][app_id] = None
        
#         # Mark if parameter exists in multiple appointments
#         if len(matching_apps) > 1:
#             row["match"] = ", ".join(matching_apps)
        
#         rows.append(row)

#     return jsonify({
#         "appointments": appointment_ids,
#         "tests": test_details,
#         "rows": rows
#     })
# # =========================================================
# # Test SIMILARITY – COMPARE Test BY APPOINTMENTS
# # =========================================================
# @Task_bp.route('/api/test/similarity', methods=["GET"])
# def get_test_similarity():
#     ids_param = request.args.get("ids")
#     params_param = request.args.get("params")
    
#     if not ids_param or not params_param:
#         return jsonify({"error": "Appointment IDs and parameters required"}), 400

#     try:
#         appointment_ids = [int(i.strip()) for i in ids_param.split(",")]
#         parameters = [p.strip() for p in params_param.split(",")]
#     except ValueError:
#         return jsonify({"error": "Invalid input data"}), 400

#     conn = get_db_connection()
#     cursor = conn.cursor(dictionary=True)

#     # Fetch test parameters for selected appointments and parameters
#     placeholders = ','.join(['%s'] * len(appointment_ids))
#     param_placeholders = ','.join(['%s'] * len(parameters))
    
#     query = f"""
#         SELECT 
#             rt.appointment_id,
#             tp.parameter_name,
#             tp.value,
#             tp.unit,
#             tp.reference_range
#         FROM RecommendedTest rt
#         JOIN TestParameter tp ON rt.id = tp.recommended_test_id
#         WHERE rt.appointment_id IN ({placeholders})
#         AND tp.parameter_name IN ({param_placeholders})
#         ORDER BY tp.parameter_name, rt.appointment_id
#     """
    
#     cursor.execute(query, appointment_ids + parameters)
#     results = cursor.fetchall()
    
#     cursor.close()
#     conn.close()

#     # Organize data by parameter
#     param_data = defaultdict(dict)
#     for row in results:
#         param_name = row['parameter_name']
#         app_id = row['appointment_id']
#         param_data[param_name][app_id] = {
#             'value': row['value'],
#             'unit': row['unit'],
#             'reference_range': row['reference_range']
#         }

#     # Compare values for each parameter
#     comparisons = []
#     for param in parameters:
#         if param not in param_data:
#             continue
            
#         values = param_data[param]
        
#         # Check if all appointments have this parameter
#         missing_apps = [app_id for app_id in appointment_ids if app_id not in values]
        
#         if missing_apps:
#             status = "missing"
#             notes = f"Missing in appointment(s): {', '.join(map(str, missing_apps))}"
#         else:
#             # Try to parse numeric values for comparison
#             numeric_values = []
#             for app_id in appointment_ids:
#                 try:
#                     val = float(values[app_id]['value']) if values[app_id]['value'] else None
#                     if val is not None:
#                         numeric_values.append(val)
#                 except (ValueError, TypeError):
#                     pass
            
#             if len(numeric_values) > 1:
#                 # Check if values are within 10% of each other
#                 min_val = min(numeric_values)
#                 max_val = max(numeric_values)
#                 avg_val = sum(numeric_values) / len(numeric_values)
                
#                 if max_val - min_val <= avg_val * 0.1:  # Within 10% range
#                     status = "match"
#                     notes = f"Values range from {min_val:.2f} to {max_val:.2f} (within 10% variation)"
#                 else:
#                     status = "different"
#                     notes = f"Values vary from {min_val:.2f} to {max_val:.2f}"
#             else:
#                 # Non-numeric or single value comparison
#                 unique_values = set()
#                 for app_id in appointment_ids:
#                     val = values[app_id]['value']
#                     if val:
#                         unique_values.add(val)
                
#                 if len(unique_values) <= 1:
#                     status = "match"
#                     notes = "Values are identical or similar"
#                 else:
#                     status = "different"
#                     notes = f"Different values: {', '.join(unique_values)}"
        
#         comparisons.append({
#             "parameter": param,
#             "values": values,
#             "status": status,
#             "notes": notes,
#             "differences": notes if status != "match" else None
#         })

#     return jsonify({
#         "appointments": appointment_ids,
#         "parameters": parameters,
#         "comparisons": comparisons
#     })
# ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
# =========================================================
# Show All Test BY APPOINTMENTS
# =========================================================
@Task_bp.route('/api/test/appointment', methods=["GET"])
def get_test():
    ids_param = request.args.get("ids")
    if not ids_param:
        return jsonify({"error": "Appointment IDs required"}), 400

    try:
        appointment_ids = [int(i.strip()) for i in ids_param.split(",")]
    except ValueError:
        return jsonify({"error": "Invalid appointment IDs"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection failed"}), 500
    
    cursor = conn.cursor(dictionary=True)

    try:
        # Fetch recommended tests for appointments
        placeholders = ','.join(['%s'] * len(appointment_ids))
        test_query = f"""
            SELECT 
                id, 
                appointment_id, 
                patient_id, 
                receptionist_id, 
                test_name, 
                created_at
            FROM RecommendedTest 
            WHERE appointment_id IN ({placeholders})
            ORDER BY appointment_id, created_at DESC
        """
        cursor.execute(test_query, appointment_ids)
        tests = cursor.fetchall()

        if not tests:
            return jsonify({
                "appointments": appointment_ids,
                "tests": [],
                "rows": [],
                "total_parameters": 0,
                "total_tests": 0,
                "message": "No tests found for the given appointments"
            })

        # Fetch parameters for each test
        test_details = []
        for test in tests:
            param_query = """
                SELECT 
                    parameter_name, 
                    value, 
                    unit, 
                    reference_range
                FROM TestParameter
                WHERE recommended_test_id = %s
                ORDER BY parameter_name
            """
            cursor.execute(param_query, (test['id'],))
            parameters = cursor.fetchall()
            
            test_details.append({
                "id": test['id'],
                "appointment_id": test['appointment_id'],
                "patient_id": test['patient_id'],
                "receptionist_id": test['receptionist_id'],
                "test_name": test['test_name'],
                "created_at": test['created_at'].isoformat() if test['created_at'] else None,
                "parameters": parameters
            })

        # Build comparison rows by parameter
        all_parameters = set()
        param_data = defaultdict(lambda: defaultdict(dict))
        param_units = defaultdict(set)

        # Collect all unique parameters and their values per appointment
        for test in test_details:
            for param in test['parameters']:
                param_name = param['parameter_name']
                all_parameters.add(param_name)
                param_units[param_name].add(param['unit'] or '')
                
                param_data[param_name][test['appointment_id']] = {
                    'value': param['value'],
                    'unit': param['unit'],
                    'reference_range': param['reference_range']
                }

        # Build rows for table comparison
        rows = []
        for param_name in sorted(all_parameters):
            row = {
                "parameter_name": param_name,
                "apps": {},
                "match": "",
                "units_match": len(param_units[param_name]) == 1
            }
            
            matching_apps = []
            for idx, app_id in enumerate(appointment_ids):
                if app_id in param_data[param_name]:
                    row["apps"][app_id] = param_data[param_name][app_id]
                    matching_apps.append(f"App {idx + 1}")
                else:
                    row["apps"][app_id] = None
            
            # Mark if parameter exists in multiple appointments
            if len(matching_apps) > 1:
                row["match"] = ", ".join(matching_apps)
            
            # Check if all values are similar (within 10% if numeric)
            values = []
            for app_id in appointment_ids:
                if app_id in param_data[param_name]:
                    val = param_data[param_name][app_id]['value']
                    if val:  # Only process non-empty values
                        try:
                            # Try to parse as float, handle ranges like "12-16"
                            if '-' in str(val):
                                # Take the midpoint of the range
                                range_parts = str(val).split('-')
                                if len(range_parts) == 2:
                                    try:
                                        mid_val = (float(range_parts[0].strip()) + float(range_parts[1].strip())) / 2
                                        values.append(mid_val)
                                    except:
                                        pass
                            else:
                                # Direct numeric value
                                float_val = float(str(val).replace(',', '').strip())
                                values.append(float_val)
                        except (ValueError, TypeError):
                            # Non-numeric value, skip numeric comparison
                            pass
            
            if len(values) > 1:
                # Check if all numeric values are within 10% of median
                median_val = sorted(values)[len(values) // 2]
                all_similar = all(
                    abs(val - median_val) <= median_val * 0.1 
                    for val in values if val is not None
                )
                if all_similar:
                    row["match"] = "All values similar"
            
            rows.append(row)

        return jsonify({
            "appointments": appointment_ids,
            "tests": test_details,
            "rows": rows,
            "total_parameters": len(all_parameters),
            "total_tests": len(test_details)
        })

    except Exception as e:
        print(f"Error in get_test: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# =========================================================
# Test SIMILARITY – COMPARE Test BY APPOINTMENTS
# =========================================================
@Task_bp.route('/api/test/similarity', methods=["GET"])
def get_test_similarity():
    ids_param = request.args.get("ids")
    params_param = request.args.get("params")
    
    if not ids_param or not params_param:
        return jsonify({"error": "Appointment IDs and parameters required"}), 400

    try:
        appointment_ids = [int(i.strip()) for i in ids_param.split(",")]
        parameters = [p.strip() for p in params_param.split(",")]
    except ValueError:
        return jsonify({"error": "Invalid input data"}), 400

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection failed"}), 500
    
    cursor = conn.cursor(dictionary=True)

    try:
        # Fetch test parameters for selected appointments and parameters
        placeholders = ','.join(['%s'] * len(appointment_ids))
        param_placeholders = ','.join(['%s'] * len(parameters))
        
        query = f"""
            SELECT 
                rt.appointment_id,
                rt.test_name,
                tp.parameter_name,
                tp.value,
                tp.unit,
                tp.reference_range
            FROM RecommendedTest rt
            JOIN TestParameter tp ON rt.id = tp.recommended_test_id
            WHERE rt.appointment_id IN ({placeholders})
            AND tp.parameter_name IN ({param_placeholders})
            ORDER BY tp.parameter_name, rt.appointment_id
        """
        
        cursor.execute(query, appointment_ids + parameters)
        results = cursor.fetchall()
        
        # Organize data by parameter
        param_data = defaultdict(dict)
        param_info = defaultdict(dict)
        
        for row in results:
            param_name = row['parameter_name']
            app_id = row['appointment_id']
            
            param_data[param_name][app_id] = {
                'value': row['value'],
                'unit': row['unit'],
                'reference_range': row['reference_range'],
                'test_name': row['test_name']
            }
            
            # Store common parameter info
            if param_name not in param_info:
                param_info[param_name] = {
                    'reference_range': row['reference_range'],
                    'unit': row['unit']
                }

        # Compare values for each parameter
        comparisons = []
        for param in parameters:
            if param not in param_data:
                comparisons.append({
                    "parameter": param,
                    "values": {},
                    "status": "missing",
                    "notes": "Parameter not found in any appointment",
                    "differences": "Parameter not available",
                    "test_names": {}
                })
                continue
                
            values = param_data[param]
            
            # Check if all appointments have this parameter
            missing_apps = [app_id for app_id in appointment_ids if app_id not in values]
            
            if missing_apps:
                status = "missing"
                notes = f"Missing in appointment(s): {', '.join(map(str, missing_apps))}"
                differences = notes
            else:
                # Try to parse numeric values for comparison
                numeric_values = []
                all_values = []
                
                for app_id in appointment_ids:
                    val = values[app_id]['value']
                    all_values.append(val)
                    
                    if val:  # Only process non-empty values
                        try:
                            # Handle range values like "12-16" or "12 - 16"
                            if val and isinstance(val, str):
                                # Clean the value
                                clean_val = val.strip()
                                
                                # Check if it's a range
                                if '-' in clean_val:
                                    range_parts = clean_val.split('-')
                                    if len(range_parts) == 2:
                                        # Take midpoint of range for comparison
                                        try:
                                            mid_val = (float(range_parts[0].strip()) + float(range_parts[1].strip())) / 2
                                            numeric_values.append({
                                                'app_id': app_id,
                                                'value': mid_val,
                                                'original': val
                                            })
                                        except:
                                            # If can't parse as float, treat as non-numeric
                                            pass
                                else:
                                    # Try to parse as single numeric value
                                    parsed_val = float(clean_val.replace(',', ''))
                                    numeric_values.append({
                                        'app_id': app_id,
                                        'value': parsed_val,
                                        'original': val
                                    })
                        except (ValueError, TypeError):
                            # Non-numeric value, skip numeric comparison
                            pass
                
                if len(numeric_values) >= 2:
                    # Analyze numeric values
                    values_list = [item['value'] for item in numeric_values]
                    min_val = min(values_list)
                    max_val = max(values_list)
                    
                    # Calculate average
                    avg_val = sum(values_list) / len(values_list)
                    
                    # Calculate percentage difference from average
                    variations = []
                    for item in numeric_values:
                        if avg_val != 0:
                            variation = abs(item['value'] - avg_val) / avg_val * 100
                            variations.append(variation)
                    
                    max_variation = max(variations) if variations else 0
                    
                    # Determine status based on variation
                    if max_variation <= 10:  # Within 10% variation
                        status = "match"
                        notes = f"Values vary by {max_variation:.1f}% (within 10% threshold)"
                        differences = f"Range: {min_val:.2f} to {max_val:.2f}"
                    elif max_variation <= 20:  # Within 20% variation
                        status = "different"
                        notes = f"Values vary by {max_variation:.1f}% (moderate variation)"
                        differences = f"Moderate variation: {min_val:.2f} to {max_val:.2f}"
                    else:  # High variation
                        status = "different"
                        notes = f"Values vary by {max_variation:.1f}% (significant variation)"
                        differences = f"High variation: {min_val:.2f} to {max_val:.2f}"
                    
                else:
                    # Non-numeric or single value comparison
                    # Clean and normalize values
                    cleaned_values = []
                    for val in all_values:
                        if val:
                            cleaned_val = str(val).strip()
                            cleaned_values.append(cleaned_val)
                    
                    unique_values = set(cleaned_values)
                    
                    if len(unique_values) == 1:
                        status = "match"
                        notes = "All values are identical"
                        differences = None
                    elif len(unique_values) == 0:
                        status = "missing"
                        notes = "No values available"
                        differences = "All values are empty"
                    else:
                        status = "different"
                        notes = f"Different values found"
                        differences = f"Multiple values: {', '.join(filter(None, unique_values))}"
            
            # Collect test names for this parameter
            test_names = {}
            for app_id in appointment_ids:
                if app_id in values:
                    test_names[app_id] = values[app_id]['test_name']
            
            # Prepare values for response
            response_values = {}
            for app_id in appointment_ids:
                if app_id in values:
                    response_values[app_id] = {
                        'value': values[app_id]['value'],
                        'unit': values[app_id]['unit'],
                        'reference_range': values[app_id]['reference_range']
                    }
                else:
                    response_values[app_id] = None
            
            comparisons.append({
                "parameter": param,
                "values": response_values,
                "status": status,
                "notes": notes,
                "differences": differences if status != "match" else None,
                "test_names": test_names,
                "parameter_info": param_info.get(param, {})
            })

        return jsonify({
            "appointments": appointment_ids,
            "parameters": parameters,
            "comparisons": comparisons,
            "analysis_date": datetime.now().isoformat(),
            "total_parameters": len(comparisons),
            "matching_parameters": len([c for c in comparisons if c['status'] == 'match']),
            "different_parameters": len([c for c in comparisons if c['status'] == 'different']),
            "missing_parameters": len([c for c in comparisons if c['status'] == 'missing'])
        })

    except Exception as e:
        print(f"Error in get_test_similarity: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# =========================================================
# Get Test Parameter Suggestions (for autocomplete)
# =========================================================
@Task_bp.route('/api/test/parameter-suggestions', methods=["GET"])
def get_parameter_suggestions():
    search = request.args.get('search', '')
    
    if not search or len(search) < 2:
        return jsonify({"suggestions": []})
    
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Database connection failed"}), 500
    
    cursor = conn.cursor(dictionary=True)
    
    try:
        query = """
            SELECT DISTINCT parameter_name 
            FROM TestParameter 
            WHERE parameter_name LIKE %s 
            ORDER BY parameter_name 
            LIMIT 10
        """
        cursor.execute(query, (f"%{search}%",))
        results = cursor.fetchall()
        
        suggestions = [row['parameter_name'] for row in results]
        return jsonify({"suggestions": suggestions})
        
    except Exception as e:
        print(f"Error in get_parameter_suggestions: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

# ------------------------------------------------------------------------------------------------------
# ==============================================================================================
# Number-2 audio and text base test comparison 
# =================================================================================================
# Step-1: transcribe the query
# =================================================================================================

# ================= LOAD FASTER-WHISPER MODEL =================
# Uses CPU + int8 → works on your HP Elitebook 840 G5 (16GB RAM)
model = whisper.load_model("base")

# Folder to save audio
AUDIO_FOLDER = os.path.join(os.getcwd(), "Audio")
os.makedirs(AUDIO_FOLDER, exist_ok=True)

# =======================================================================
# Step 1: Transcribe Query
# =======================================================================
@Task_bp.route("/api/transcribe/queary", methods=["POST"])
def transcribe():
    try:
        if "audio" not in request.files:
            return jsonify({"error": "No audio file uploaded"}), 400

        audio_file = request.files["audio"]
        appointment_id = request.form.get("appointment_id")

        if not appointment_id:
            return jsonify({"error": "Missing appointment_id"}), 400

        # Save audio file
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"Queary_{appointment_id}_{timestamp}.webm"
        save_path = os.path.join(AUDIO_FOLDER, filename)
        audio_file.save(save_path)

        # Transcribe using faster-whisper
        result = model.transcribe(save_path, fp16=False)
        transcription_text = result["text"].strip()

        return jsonify({
            "success": True,
            "transcription": transcription_text,
            "filename": filename
        }), 200

    except Exception as e:
        return jsonify({"error": f"Transcription failed: {str(e)}"}), 500

# =======================================================================
# Step 2: Execute Query
# =======================================================================
# =======================================================================
# Step 2: Execute Query
# =======================================================================
@Task_bp.route("/api/execute/queary", methods=["POST"])
def execute_queary():
    try:
        data = request.get_json()
        appointment_id = data.get("appointment_id")
        query_text = data.get("transcription", "").strip()

        if not appointment_id or not query_text:
            return jsonify({"error": "Missing required fields"}), 400

        # Parse query with ENHANCED REGEX PATTERNS
        params = parse_query_enhanced(query_text)
        
        # Get patient ID from appointment
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        
        cur.execute("SELECT patient_id FROM Appointment WHERE id = %s", (appointment_id,))
        appointment = cur.fetchone()
        
        if not appointment:
            conn.close()
            return jsonify({"error": "Appointment not found"}), 404
        
        patient_id = appointment['patient_id']
        
        # Fetch test data
        test_data = fetch_test_data(
             cur,
             patient_id,
             params.get("test_name"),
             params.get("parameter_name"),
             params.get("time_type"),
             params.get("time_value"),
             params.get("limit")
        )
        
        conn.close()
        
        return jsonify({
            "success": True,
            "query_params": params,
            "test_data": test_data,
            "summary": {
                "total_appointments": len(test_data),
                "query": query_text
            }
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"Query execution failed: {str(e)}"}), 500

# =======================================================================
# ENHANCED QUERY PARSER WITH REGULAR EXPRESSIONS
# =======================================================================
def parse_query_enhanced(query_text):
    """Parse natural language query with enhanced regular expression patterns."""
    query = query_text.lower()
    
    params = {
        "action": "show",              # show | compare | give | tell
        "test_name": None,
        "parameter_name": None,
        "time_type": "appointments",   # appointments | weeks | months | years | days
        "time_value": 1,
        "limit": 5,
        "raw_query": query_text
    }
    
    # ============================================
    # ENHANCED REGULAR EXPRESSION PATTERNS
    # ============================================
    
    # PATTERN 1: Show WBC from blood test for last 2 weeks
    pattern1 = re.compile(
        r'(show|compare|give|tell)\s+'
        r'([a-z\s]+(?:count|level|value)?)\s+'
        r'(?:from|in)\s+'
        r'(?:the\s+)?'
        r'(blood\s+test|urine\s+test|liver\s+function\s+test|renal\s+function\s+test|lft|rft|cbc|urinalysis|lipid\s+profile)\s+'
        r'for\s+(?:the\s+)?'
        r'last\s+(\d+)\s+(week|month|year|appointment)s?',
        re.IGNORECASE
    )
    
    # PATTERN 2: Blood test WBC last 3 months
    pattern2 = re.compile(
        r'(?:show\s+)?'
        r'([a-z\s]+(?:count|level|value)?)\s+'
        r'(?:from|in)\s+'
        r'(blood\s+test|urine\s+test|liver\s+test|kidney\s+test)\s+'
        r'last\s+(\d+)\s+(month|year|week)s?',
        re.IGNORECASE
    )
    
    # PATTERN 3: Compare hemoglobin for last 2 appointments
    pattern3 = re.compile(
        r'(compare)\s+'
        r'([a-z\s]+)\s+'
        r'(?:from|in)\s+'
        r'([a-z\s]+test|[a-z\s]+)\s+'
        r'for\s+'
        r'last\s+(\d+)\s+appointments?',
        re.IGNORECASE
    )
    
    # PATTERN 4: Simple parameter only
    pattern4 = re.compile(
        r'(show|compare|give)\s+'
        r'(hemoglobin|rbc|wbc|platelet|hematocrit|color|ph|protein|glucose|alt|ast|alkphos|bilirubin|albumin|creatinine|bun|sodium|potassium|chloride)\s+'
        r'results?',
        re.IGNORECASE
    )
    
    # PATTERN 5: For last X days/weeks/months/years
    pattern5 = re.compile(
        r'for\s+(?:the\s+)?'
        r'last\s+(\d+)\s+(day|days|week|weeks|month|months|year|years)',
        re.IGNORECASE
    )
    
    # PATTERN 6: Recent X appointments
    pattern6 = re.compile(
        r'recent\s+(\d+)\s+appointments?',
        re.IGNORECASE
    )
    
    # PATTERN 7: Show parameter values from test
    pattern7 = re.compile(
        r'show\s+'
        r'([a-z\s]+)\s+'
        r'(?:values?|levels?|count)?\s+'
        r'(?:from|of)\s+'
        r'([a-z\s]+test|[a-z\s]+)',
        re.IGNORECASE
    )
    
    # PATTERN 8: Last X appointments report
    pattern8 = re.compile(
        r'last\s+(\d+)\s+appointments?\s+'
        r'(?:report|results?)',
        re.IGNORECASE
    )
    
    # PATTERN 9: Give me X from Y test
    pattern9 = re.compile(
        r'(?:give\s+me|show\s+me|tell\s+me)\s+'
        r'([a-z\s]+)\s+'
        r'(?:from|of)\s+'
        r'([a-z\s]+test|[a-z\s]+)',
        re.IGNORECASE
    )
    
    # PATTERN 10: What is my X level
    pattern10 = re.compile(
        r'what\s+(?:is|are)\s+(?:my|the)\s+'
        r'([a-z\s]+)\s+'
        r'(?:level|value|count|reading)',
        re.IGNORECASE
    )
    
    # PATTERN 11: Show X for last Y appointments
    pattern11 = re.compile(
        r'show\s+'
        r'([a-z\s]+)\s+'
        r'for\s+'
        r'last\s+(\d+)\s+appointments?',
        re.IGNORECASE
    )
    
    # PATTERN 12: Get X from Y for last Z appointments
    pattern12 = re.compile(
        r'(?:get|show|compare)\s+'
        r'([a-z\s]+)\s+'
        r'(?:from|in)\s+'
        r'([a-z\s]+)\s+'
        r'for\s+'
        r'last\s+(\d+)\s+appointments?',
        re.IGNORECASE
    )
    
    # ============================================
    # COMPREHENSIVE TEST AND PARAMETER MAPPINGS
    # ============================================
    test_map = {
        "BLOOD TEST": ["blood test", "cbc", "complete blood count", "hematology", "blood"],
        "URINE TEST": ["urine", "urinalysis", "urine test", "urine analysis"],
        "LIVER FUNCTION TEST": ["liver function test", "lft", "liver test", "hepatic function", "liver"],
        "RENAL FUNCTION TEST": ["renal function test", "rft", "kidney test", "renal panel", "kidney", "renal"]
    }
    
    # Complete parameter mappings for all tests
    param_map = {
        # Blood Test Parameters
        "HEMOGLOBIN": ["hemoglobin", "hb", "hgb", "hemo"],
        "RBC": ["rbc", "red blood cell", "erythrocyte", "red cell", "red blood"],
        "WBC": ["wbc", "white blood cell", "leukocyte", "white cell", "white blood"],
        "PLATELET": ["platelet", "platelets", "thrombocyte", "platelet count"],
        "HEMATOCRIT": ["hematocrit", "hct", "pcv", "packed cell volume"],
        
        # Urine Test Parameters
        "COLOR": ["color", "urine color", "colour"],
        "PH": ["ph", "urine ph", "ph level"],
        "PROTEIN": ["protein", "urine protein", "protein level"],
        "GLUCOSE": ["glucose", "urine glucose", "sugar in urine"],
        
        # Liver Function Test Parameters
        "ALT": ["alt", "sgpt", "alanine transaminase", "alt level"],
        "AST": ["ast", "sgot", "aspartate transaminase", "ast level"],
        "ALKPHOS": ["alkphos", "alkaline phosphatase", "alp"],
        "BILIRUBIN": ["bilirubin", "total bilirubin", "bilirubin level"],
        "ALBUMIN": ["albumin", "serum albumin", "albumin level"],
        
        # Renal Function Test Parameters
        "CREATININE": ["creatinine", "serum creatinine", "creatinine level"],
        "BUN": ["bun", "blood urea nitrogen", "urea"],
        "SODIUM": ["sodium", "na", "sodium level"],
        "POTASSIUM": ["potassium", "k", "potassium level"],
        "CHLORIDE": ["chloride", "cl", "chloride level"],
        
        # Other common parameters
        "APPEARANCE": ["appearance", "clarity", "urine appearance"],
        "SPECIFIC GRAVITY": ["specific gravity", "sg", "gravity"],
        "KETONES": ["ketones", "ketone", "ketone bodies"],
        "NITRITE": ["nitrite"],
        "LEUKOCYTES": ["leukocytes", "leukocyte esterase"],
        "UROBILINOGEN": ["urobilinogen"],
        "BLOOD": ["blood", "hematuria", "blood in urine"]
    }
    
    # Try each pattern in order
    patterns = [pattern1, pattern2, pattern3, pattern4, pattern5, 
                pattern6, pattern7, pattern8, pattern9, pattern10,
                pattern11, pattern12]
    
    matched = False
    
    for pattern in patterns:
        match = pattern.search(query)
        if match:
            groups = match.groups()
            matched = True
            
            # Extract action from pattern
            if groups and groups[0]:
                action_word = groups[0].lower()
                if 'compare' in action_word:
                    params["action"] = "compare"
                elif 'give' in action_word:
                    params["action"] = "give"
                elif 'tell' in action_word:
                    params["action"] = "tell"
                else:
                    params["action"] = "show"
            
            # Extract parameter name
            param_found = False
            for i in range(1, 4):  # Check groups for parameter
                if i < len(groups) and groups[i]:
                    potential_param = groups[i].strip().lower()
                    
                    # Check against parameter mappings
                    for param_key, aliases in param_map.items():
                        # Check if potential_param matches any alias
                        for alias in aliases:
                            if alias in potential_param or potential_param in alias:
                                params["parameter_name"] = param_key
                                param_found = True
                                break
                        if param_found:
                            break
                    if param_found:
                        break
            
            # Extract test name
            test_found = False
            for i in range(2, 4):  # Check groups for test name
                if i < len(groups) and groups[i]:
                    potential_test = groups[i].strip().lower()
                    
                    # Check against test mappings
                    for test_key, aliases in test_map.items():
                        for alias in aliases:
                            if alias in potential_test or potential_test in alias:
                                params["test_name"] = test_key
                                test_found = True
                                break
                        if test_found:
                            break
                    if test_found:
                        break
            
            # Extract time value and unit
            for i in range(len(groups)):
                if groups[i] and str(groups[i]).isdigit():
                    params["time_value"] = int(groups[i])
                    
                    # Find time unit in next group
                    if i + 1 < len(groups) and groups[i + 1]:
                        time_unit = groups[i + 1].lower().rstrip('s')
                        
                        if time_unit in ['week', 'month', 'year', 'day']:
                            params["time_type"] = f"{time_unit}s"
                            if time_unit == 'week':
                                params["limit"] = min(params["time_value"] * 7, 100)
                            elif time_unit == 'month':
                                params["limit"] = min(params["time_value"] * 30, 365)
                            elif time_unit == 'year':
                                params["limit"] = min(params["time_value"] * 365, 1000)
                            elif time_unit == 'day':
                                params["limit"] = min(params["time_value"], 30)
                        elif time_unit == 'appointment':
                            params["time_type"] = "appointments"
                            params["limit"] = min(params["time_value"], 20)
                    break
            break  # Stop after first match
    
    # If no pattern matched, use fallback parsing
    if not matched:
        return parse_query_fallback(query_text)
    
    # Ensure we have at least a parameter name (fallback search)
    if not params["parameter_name"]:
        for param_key, aliases in param_map.items():
            for alias in aliases:
                if re.search(r'\b' + re.escape(alias) + r'\b', query):
                    params["parameter_name"] = param_key
                    break
            if params["parameter_name"]:
                break
    
    # Ensure we have at least a test name (fallback search)
    if not params["test_name"]:
        for test_key, aliases in test_map.items():
            for alias in aliases:
                if re.search(r'\b' + re.escape(alias) + r'\b', query):
                    params["test_name"] = test_key
                    break
            if params["test_name"]:
                break
    
    return params

def parse_query_fallback(query_text):
    """Fallback parser for when regex patterns don't match."""
    query = query_text.lower()

    params = {
        "action": "show",              # show | compare | give | tell
        "test_name": None,
        "parameter_name": None,
        "time_type": "appointments",   # appointments | weeks | months | years
        "time_value": 1,
        "limit": 5,
        "raw_query": query_text
    }

    # -----------------------------
    # ACTION (Show / Compare / Give / Tell)
    # -----------------------------
    if "compare" in query:
        params["action"] = "compare"
    elif "give" in query:
        params["action"] = "give"
    elif "tell" in query:
        params["action"] = "tell"

    # -----------------------------
    # TEST NAME
    # -----------------------------
    test_map = {
        "BLOOD TEST": ["blood test", "cbc", "complete blood count"],
        "URINE TEST": ["urine", "urinalysis"],
        "LIVER FUNCTION TEST": ["liver", "lft", "liver function"],
        "RENAL FUNCTION TEST": ["renal", "kidney", "rft", "renal function"]
    }

    for test, keys in test_map.items():
        if any(k in query for k in keys):
            params["test_name"] = test
            break

    # -----------------------------
    # PARAMETER NAME
    # -----------------------------
    param_map = {
        # Blood Test
        "HEMOGLOBIN": ["hemoglobin", "hb", "hgb"],
        "RBC": ["rbc", "red blood cell"],
        "WBC": ["wbc", "white blood cell"],
        "PLATELET": ["platelet"],
        "HEMATOCRIT": ["hematocrit", "hct"],
        
        # Urine Test
        "COLOR": ["color", "colour"],
        "PH": ["ph"],
        "PROTEIN": ["protein"],
        "GLUCOSE": ["glucose", "sugar"],
        
        # Liver Test
        "ALT": ["alt", "sgpt"],
        "AST": ["ast", "sgot"],
        "ALKPHOS": ["alkphos", "alkaline phosphatase"],
        "BILIRUBIN": ["bilirubin"],
        "ALBUMIN": ["albumin"],
        
        # Renal Test
        "CREATININE": ["creatinine"],
        "BUN": ["bun", "urea"],
        "SODIUM": ["sodium", "na"],
        "POTASSIUM": ["potassium", "k"],
        "CHLORIDE": ["chloride", "cl"]
    }

    for param, keys in param_map.items():
        if any(k in query for k in keys):
            params["parameter_name"] = param
            break

    # -----------------------------
    # TIME FILTER
    # -----------------------------
    time_match = re.search(r'last\s+(\d+)\s*(appointment|appointments|week|weeks|month|months|year|years|day|days)', query)

    if time_match:
        value = int(time_match.group(1))
        unit = time_match.group(2)

        if "appointment" in unit:
            params["time_type"] = "appointments"
            params["limit"] = value
        elif "week" in unit:
            params["time_type"] = "weeks"
        elif "month" in unit:
            params["time_type"] = "months"
        elif "year" in unit:
            params["time_type"] = "years"
        elif "day" in unit:
            params["time_type"] = "days"

        params["time_value"] = value

    return params

# NOW FILTERS SPECIFIC PARAMETERS ONLY FOR ALL TESTS
def fetch_test_data(cursor, patient_id, test_name=None, parameter_name=None,
                    time_type="appointments", time_value=1, limit=5):

    base_query = """
        SELECT 
            A.id as appointment_id,
            A.date as appointment_date,
            RT.test_name,
            TP.parameter_name,
            TP.value,
            TP.unit,
            TP.reference_range
        FROM Appointment A
        JOIN RecommendedTest RT ON A.id = RT.appointment_id
        JOIN TestParameter TP ON RT.id = TP.recommended_test_id
        WHERE A.patient_id = %s
    """

    params = [patient_id]

    # -----------------------------
    # TEST NAME FILTERING (STRICT)
    # -----------------------------
    if test_name:
        test_name_upper = test_name.upper()
        
        if test_name_upper == "BLOOD TEST":
            base_query += " AND (RT.test_name LIKE %s OR RT.test_name LIKE %s OR RT.test_name LIKE %s)"
            params.extend(["%blood%", "%cbc%", "%complete%"])
        elif test_name_upper == "URINE TEST":
            base_query += " AND (RT.test_name LIKE %s OR RT.test_name LIKE %s)"
            params.extend(["%urine%", "%urinalysis%"])
        elif test_name_upper == "LIVER FUNCTION TEST":
            base_query += " AND (RT.test_name LIKE %s OR RT.test_name LIKE %s)"
            params.extend(["%liver%", "%lft%"])
        elif test_name_upper == "RENAL FUNCTION TEST":
            base_query += " AND (RT.test_name LIKE %s OR RT.test_name LIKE %s)"
            params.extend(["%renal%", "%kidney%", "%rft%"])

    # -----------------------------
    # PARAMETER NAME FILTERING (VERY STRICT)
    # -----------------------------
    if parameter_name:
        param_upper = parameter_name.upper()
        
        # Build parameter-specific SQL conditions
        param_conditions = []
        
        # Blood Test Parameters
        if param_upper == "HEMOGLOBIN":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%hemoglobin%", "%hb%"])
        elif param_upper == "RBC":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%rbc%", "%red blood%"])
        elif param_upper == "WBC":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%wbc%", "%white blood%"])
        elif param_upper == "PLATELET":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%platelet%", "%thrombocyte%"])
        elif param_upper == "HEMATOCRIT":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%hematocrit%", "%hct%"])
        
        # Urine Test Parameters
        elif param_upper == "COLOR":
            param_conditions.append("TP.parameter_name LIKE %s")
            params.append("%color%")
        elif param_upper == "PH":
            param_conditions.extend(["LOWER(TP.parameter_name) = %s", "TP.parameter_name LIKE %s"])
            params.extend(["ph", "%ph%"])
        elif param_upper == "PROTEIN":
            param_conditions.append("TP.parameter_name LIKE %s")
            params.append("%protein%")
        elif param_upper == "GLUCOSE":
            param_conditions.append("TP.parameter_name LIKE %s")
            params.append("%glucose%")
        
        # Liver Function Test Parameters
        elif param_upper == "ALT":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%alt%", "%sgpt%"])
        elif param_upper == "AST":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%ast%", "%sgot%"])
        elif param_upper == "ALKPHOS":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%alkphos%", "%alkaline%"])
        elif param_upper == "BILIRUBIN":
            param_conditions.append("TP.parameter_name LIKE %s")
            params.append("%bilirubin%")
        elif param_upper == "ALBUMIN":
            param_conditions.append("TP.parameter_name LIKE %s")
            params.append("%albumin%")
        
        # Renal Function Test Parameters
        elif param_upper == "CREATININE":
            param_conditions.append("TP.parameter_name LIKE %s")
            params.append("%creatinine%")
        elif param_upper == "BUN":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%bun%", "%urea%"])
        elif param_upper == "SODIUM":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%sodium%", "%na%"])
        elif param_upper == "POTASSIUM":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%potassium%", "%k%"])
        elif param_upper == "CHLORIDE":
            param_conditions.extend(["TP.parameter_name LIKE %s", "TP.parameter_name LIKE %s"])
            params.extend(["%chloride%", "%cl%"])
        
        # Add parameter conditions to query
        if param_conditions:
            base_query += " AND (" + " OR ".join(param_conditions) + ")"
        else:
            # Fallback: generic parameter matching
            base_query += " AND TP.parameter_name LIKE %s"
            params.append(f"%{parameter_name}%")

    # -----------------------------
    # TIME FILTER
    # -----------------------------
    if time_type == "weeks":
        base_query += " AND A.date >= DATE_SUB(CURDATE(), INTERVAL %s WEEK)"
        params.append(time_value)
    elif time_type == "months":
        base_query += " AND A.date >= DATE_SUB(CURDATE(), INTERVAL %s MONTH)"
        params.append(time_value)
    elif time_type == "years":
        base_query += " AND A.date >= DATE_SUB(CURDATE(), INTERVAL %s YEAR)"
        params.append(time_value)
    elif time_type == "days":
        base_query += " AND A.date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)"
        params.append(time_value)

    base_query += " ORDER BY A.date DESC"

    if time_type == "appointments":
        base_query += " LIMIT %s"
        params.append(limit)

    cursor.execute(base_query, params)
    rows = cursor.fetchall()

    # -----------------------------
    # GROUP BY APPOINTMENT - STRICT PARAMETER FILTERING
    # -----------------------------
    grouped = {}
    for r in rows:
        aid = r["appointment_id"]
        param_name = r["parameter_name"].lower()
        
        # Check if this parameter matches the requested parameter
        if parameter_name:
            param_search = parameter_name.lower()
            is_match = False
            
            # Blood Test Parameters
            if param_search == "hemoglobin":
                is_match = "hemoglobin" in param_name or "hb" in param_name
            elif param_search == "rbc":
                is_match = "rbc" in param_name or "red" in param_name
            elif param_search == "wbc":
                is_match = "wbc" in param_name or "white" in param_name
            elif param_search == "platelet":
                is_match = "platelet" in param_name
            elif param_search == "hematocrit":
                is_match = "hematocrit" in param_name or "hct" in param_name
            
            # Urine Test Parameters
            elif param_search == "color":
                is_match = "color" in param_name or "colour" in param_name
            elif param_search == "ph":
                is_match = "ph" in param_name
            elif param_search == "protein":
                is_match = "protein" in param_name
            elif param_search == "glucose":
                is_match = "glucose" in param_name or "sugar" in param_name
            
            # Liver Test Parameters
            elif param_search == "alt":
                is_match = "alt" in param_name or "sgpt" in param_name
            elif param_search == "ast":
                is_match = "ast" in param_name or "sgot" in param_name
            elif param_search == "alkphos":
                is_match = "alkphos" in param_name or "alkaline" in param_name
            elif param_search == "bilirubin":
                is_match = "bilirubin" in param_name
            elif param_search == "albumin":
                is_match = "albumin" in param_name
            
            # Renal Test Parameters
            elif param_search == "creatinine":
                is_match = "creatinine" in param_name
            elif param_search == "bun":
                is_match = "bun" in param_name or "urea" in param_name
            elif param_search == "sodium":
                is_match = "sodium" in param_name or "na" in param_name
            elif param_search == "potassium":
                is_match = "potassium" in param_name or "k" in param_name
            elif param_search == "chloride":
                is_match = "chloride" in param_name or "cl" in param_name
            
            else:
                # Generic fallback
                is_match = param_search in param_name
            
            if not is_match:
                continue  # Skip parameters that don't match

        if aid not in grouped:
            grouped[aid] = {
                "appointment_id": aid,
                "appointment_date": str(r["appointment_date"]),
                "test_name": r["test_name"],
                "parameters": []
            }

        grouped[aid]["parameters"].append({
            "parameter_name": r["parameter_name"],
            "value": r["value"],
            "unit": r["unit"],
            "reference_range": r["reference_range"]
        })

    # Convert to list and sort by appointment date (most recent first)
    result = list(grouped.values())
    result.sort(key=lambda x: x["appointment_date"], reverse=True)
    
    return result