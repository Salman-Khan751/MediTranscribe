from flask import Blueprint, request, jsonify
from Resources.db import get_db_connection
from datetime import date, datetime, time, timedelta
from flask_cors import CORS
Doctor_bp = Blueprint('Doctor', __name__)
from word2number import w2n 
import re
# Home page
# get by id of all new appointment which status is Active
@Doctor_bp.route('/api/patient/status_active/<int:doctor_id>', methods=["GET"])
def get_all_status_active_appointments(doctor_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    SELECT 
    a.doctor_id,
    a.patient_id,
    a.mr_no,
    p.picture_path AS patient_picture,
    p.gender,
    p.name AS patient_name,
    p.age AS patient_age,
    a.id,
    a.date,
    a.time,
    a.status,
    doc.specialization AS doctor_specialization,
    d.picture_path AS doctor_picture,
    d.name AS doctor_name
FROM Appointment a
JOIN User p ON a.patient_id = p.id
JOIN User d ON a.doctor_id = d.id
JOIN Doctor doc ON d.id = doc.id 
WHERE a.doctor_id = %s
  AND a.status = 'active'
  AND a.date = CURDATE()
ORDER BY a.time ASC
    """

    cursor.execute(query, (doctor_id,))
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


# Vital page
#get vitals on the base of appointments id
@Doctor_bp.route('/api/patient/vital/<int:appointment_id>', methods=["GET"])
def get_vital(appointment_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    select 
    v.id,
    v.appointment_id as appointment_id,
    v.BP_systolic as BP_systolic,
    v.BP_diastolic as BP_diastolic,
    v.weight as weight,
    v.temperature as temperature, 
    a.patient_id as patient_id,
    a.mr_no as mr_no
    FROM vital v
    JOIN appointment a ON v.appointment_id = a.id
    WHERE a.id = %s;

    """
    cursor.execute(query, (appointment_id,))
    results = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(results)

#Test list according to patient id
# get all test by appoinment id
@Doctor_bp.route('/api/patient/test/<int:p_id>', methods=["GET"])
def get_all_test(p_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    select  
        a.id,
        a.mr_no as mr_no,
        t.appointment_id as appointment_id,
        t.patient_id as patient_id,
        t.test_name as test_name,
        t.date as date
        from appointment a 	join RecommendedTest t on a.id=t.appointment_id where t.patient_id = %s order by date desc;

    """

    cursor.execute(query, (p_id,))
    results = cursor.fetchall()

    cursor.close()
    conn.close()

    # Convert MySQL types into JSON serializable strings
    for row in results:
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")    

    return jsonify(results)



@Doctor_bp.route('/api/test/details/<int:p_id>/<test_name>/<int:mr_no>', methods=["GET"])
def get_test_details(p_id,mr_no,test_name):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    SELECT
    u.id AS user_id,
    u.name AS name,
    u.gender AS gender,
    u.age AS age,
    a.id AS appointment_id,
    a.mr_no AS mr_no,
    a.date AS appointment_date,
    t.id AS recommended_test_id,
    t.test_name AS test_name,
    p.id AS parameter_id,
    p.parameter_name AS parameter_name,
    p.value AS value,
    p.unit AS unit,
    p.reference_range AS reference_range
FROM User u
JOIN Appointment a ON u.id = a.patient_id
JOIN RecommendedTest t ON a.id = t.appointment_id
JOIN TestParameter p ON t.id = p.recommended_test_id
WHERE u.id = %s
  AND t.test_name = %s
  AND a.mr_no = %s;
    """

    cursor.execute(query, (p_id,test_name,mr_no,))
    results = cursor.fetchall()

    cursor.close()
    conn.close()

    # Convert MySQL types into JSON serializable strings
    for row in results:
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")    

    return jsonify(results)



# Profile page
@Doctor_bp.route('/doctor/<int:id>', methods=['GET'])
def get_doctor(id):
    con = get_db_connection()
    cursor = con.cursor(dictionary=True)

    # Try fetching joined User + Doctor
    query = """
        SELECT 
            d.id,
            d.name AS name,
            d.email AS email,
            d.phone_number AS phone_number,
            d.gender AS gender,
            d.age AS age,
            d.picture_path AS picture_path,
            doc.specialization AS specialization,
            doc.year_of_experience AS year_of_experience
        FROM User d
        LEFT JOIN Doctor doc ON d.id = doc.id
        WHERE d.id = %s
    """
    cursor.execute(query, (id,))
    user = cursor.fetchone()

    # If no doctor fields found, run fallback query (only User table)
    if user and not user.get("specialization") and not user.get("year_of_experience"):
        cursor.execute("SELECT * FROM User WHERE id = %s", (id,))
        user = cursor.fetchone()

    cursor.close()
    con.close()

    if not user:
        return jsonify({'message': 'User not found'}), 404

    # Remove sensitive fields
    user.pop("password_hash", None)
    user.pop("salt", None)

    return jsonify(user), 200

@Doctor_bp.route('/update/doctor/<int:user_id>', methods=['PUT'])
def update_doctor(user_id):
    data = request.get_json()

    con = get_db_connection()
    cursor = con.cursor(dictionary=True)

    # First check if user exists
    cursor.execute("SELECT * FROM User WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    if not user:
        cursor.close()
        con.close()
        return jsonify({'message': 'User not found'}), 404

    # Check if doctor exists
    cursor.execute("SELECT * FROM Doctor WHERE id = %s", (user_id,))
    doctor = cursor.fetchone()

    # --- Update User table ---
    name = data.get('name', user['name'])
    profession = data.get('profession', user.get('profession'))
    email = data.get('email', user['email'])
    phone_number = data.get('phone_number', user['phone_number'])
    gender = data.get('gender', user['gender'])
    age = data.get('age', user['age'])
    picture_path = data.get('picture_path', user['picture_path'])

    cursor.execute(
        """UPDATE User 
           SET name=%s, profession=%s, email=%s, phone_number=%s, 
               gender=%s, age=%s, picture_path=%s
           WHERE id=%s""",
        (name, profession, email, phone_number, gender, age, picture_path, user_id)
    )

    # --- Update or Insert Doctor table ---
    specialization = data.get('specialization', None if not doctor else doctor['specialization'])
    year_of_experience = data.get('year_of_experience', None if not doctor else doctor['year_of_experience'])

    if doctor:
        # If doctor exists, update
        cursor.execute(
            """UPDATE Doctor 
               SET specialization=%s, year_of_experience=%s
               WHERE id=%s""",
            (specialization, year_of_experience, user_id)
        )
    else:
        # If doctor does not exist, insert new row
        cursor.execute(
            """INSERT INTO Doctor (id, specialization, year_of_experience)
               VALUES (%s, %s, %s)""",
            (user_id, specialization, year_of_experience)
        )

    # Commit changes
    con.commit()

    cursor.close()
    con.close()

    return jsonify({'message': 'Doctor and User updated successfully'}), 200


# get by id of all previous appointment which status is complete
@Doctor_bp.route('/appointments/completed/<int:doctor_id>', methods=["GET"])
def get_all_status_completeded_appointments(doctor_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
   SELECT 
    a.id,
    a.patient_id,
    a.mr_no,
    a.date,
    a.time,
    a.status,
    p.picture_path AS patient_picture,
    p.gender,
    p.name AS patient_name,
    p.age AS patient_age,
    d.name AS doctor_name
FROM Appointment a
JOIN User p ON a.patient_id = p.id
JOIN User d ON a.doctor_id = d.id
WHERE a.doctor_id = %s
  AND a.status = 'completed'
    """

    cursor.execute(query, (doctor_id,))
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

