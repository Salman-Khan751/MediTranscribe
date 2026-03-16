from flask import Blueprint, jsonify, request
from Resources.db import get_db_connection
from datetime import date, datetime, time, timedelta
from flask_cors import CORS

Receptionist_bp = Blueprint('Receptionist', __name__)

# ReceptionistHome page
#get all appointments
@Receptionist_bp.route("/appointments/patient/all", methods=["GET"])
def get_patient_appointments():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    SELECT 
        a.id AS appointment_id,
        a.date,
        a.time,
        a.mr_no,
        a.doctor_id as doctor_id,
        a.patient_id as patient_id,
        d.name AS doctor_name,
        d.picture_path AS doctor_path,
        d.profession AS doctor_profession,        
        p.name AS patient_name,
        p.picture_path AS patient_path,
        p.age AS patient_age,
        p.gender AS patient_gender,
        p.profession AS patient_profession
    FROM Appointment a
    JOIN User d ON a.doctor_id = d.id
    JOIN User p ON a.patient_id = p.id
    WHERE p.profession = 'patient'
    ORDER BY a.date DESC, a.time DESC;
    """

    cursor.execute(query)
    results = cursor.fetchall()

    cursor.close()
    conn.close()

    # Convert MySQL types into JSON serializable strings
    for row in results:
        # Convert DATE → string
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")

        # Convert TIME → string
        if isinstance(row.get("time"), time):
            row["time"] = row["time"].strftime("%H:%M:%S")
        elif isinstance(row.get("time"), timedelta):
            total_seconds = row["time"].seconds
            hours = total_seconds // 3600
            minutes = (total_seconds % 3600) // 60
            seconds = total_seconds % 60
            row["time"] = f"{hours:02}:{minutes:02}:{seconds:02}"

    return jsonify(results)
# UpdateDetails Page
#specialization route
@Receptionist_bp.route("/specialization", methods=["GET"])
def get_doctor_specialization():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    query = """
    select specialization from doctor;
    """
    cursor.execute(query)
    results = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(results)
#doctor route
@Receptionist_bp.route("/doctors", methods=["GET"])
def get_doctor():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    query = """
    SELECT 
    d.id,
    d.name AS doctor_name,
    d.picture_path AS doctor_path,
    d.profession AS doctor_profession,
	doc.specialization as specialization,
    doc.year_of_experience as years
FROM user d
JOIN doctor doc ON d.id = doc.id
WHERE d.profession = 'doctor';
    """
    cursor.execute(query)
    results = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(results)
#Add appoinment route
@Receptionist_bp.route('/appointment', methods=['POST'])
def add_appointment():
    data = request.get_json()

    p_id = data.get('p_id')           
    d_id = data.get('d_id')           
    mrNo = data.get('mrNo')           
    time = data.get('time') 
    date = data.get('date')
    status = data.get('status')

    if any(v is None for v in [p_id, d_id, mrNo, time, date, status]):
        return jsonify({
            'message': 'Missing required fields', 
            'required_fields': ['p_id', 'd_id', 'mrNo', 'time', 'date', 'status']
        }), 400

    con = get_db_connection()
    cursor = con.cursor()

    try:
        cursor.execute("""
            INSERT INTO Appointment (patient_id, doctor_id, mr_no, time, date, status)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (p_id, d_id, mrNo, time, date, status))

        con.commit()

    except Exception as e:
        con.rollback()
        return jsonify({
            'message': 'Error adding Appointment', 
            'error': str(e),
            'details': 'Check if IDs exist in related tables'
        }), 500

    finally:
        cursor.close()
        con.close()

    return jsonify({'message': 'Appointment added successfully'})
# ReceptionistSearchAddPatient page
@Receptionist_bp.route("/user/patient/all", methods=["GET"])
def get_patient():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
        SELECT u.*
        FROM User u
        LEFT JOIN Appointment a ON u.id = a.patient_id
        WHERE u.profession = 'patient'
          AND a.id IS NULL;
    """

    cursor.execute(query)
    results = cursor.fetchall()

    cursor.close()
    conn.close()
    return jsonify(results)
# ReceptionistSearchPatient page
# completed appointments
@Receptionist_bp.route("/appointment/completed", methods=["GET"])
def get_pending_appointments():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)    

    query = """
    SELECT 
        p.picture_path AS patient_picture,
        p.name AS patient_name,
        p.age AS patient_age,
        p.gender AS patient_gender,
        a.patient_id AS patient_id,   
        a.id,
        a.date,
        a.time,
        a.mr_no,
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

# Add test page
@Receptionist_bp.route('/api/tests', methods=['POST'])
def add_test():
    data = request.get_json()
    flush=True
    try:
        appointment_id = int(data.get('appointment_id'))
        patient_id = int(data.get('patient_id'))
        receptionist_id = int(data.get('receptionist_id'))
    except (ValueError, TypeError):
        return jsonify({
            'message': 'Invalid ID format. IDs must be integers.'
        }), 400

    test_name = data.get('test_name')
    date = data.get('date')
    parameters = data.get('parameters', [])

    # Validate required fields
    if any(v in [None, ""] for v in [appointment_id, patient_id, receptionist_id, test_name, date]):
        return jsonify({
            'message': 'Missing required fields',
            'required_fields': ['appointment_id', 'patient_id', 'receptionist_id', 'test_name', 'date']
        }), 400

    con = get_db_connection()
    cursor = con.cursor()

    try:
        #  Insert into RecommendedTest
        cursor.execute("""
            INSERT INTO RecommendedTest (appointment_id, patient_id, receptionist_id, test_name, date)
            VALUES (%s, %s, %s, %s, %s)
        """, (appointment_id, patient_id, receptionist_id, test_name, date))
        con.commit()

        recommended_test_id = cursor.lastrowid
        flush=True

        #  Insert test parameters
        for param in parameters:
            parameter_name = param.get('parameter_name', '')
            value = param.get('value', '')
            unit = param.get('unit', '')
            reference_range = param.get('reference_range', '')

            cursor.execute("""
                INSERT INTO TestParameter (recommended_test_id, parameter_name, value, unit, reference_range)
                VALUES (%s, %s, %s, %s, %s)
            """, (
                recommended_test_id,
                parameter_name,
                value,
                unit,
                reference_range
            ))

        con.commit()
        flush=True

    except Exception as e:
        import traceback
        print("\n ERROR in /api/tests route:", e)
        traceback.print_exc()
        con.rollback()
        return jsonify({
            'message': 'Error adding test and parameters',
            'error': str(e),
            'details': 'Check foreign keys or missing fields in parameters'
        }), 500

    finally:
        cursor.close()
        con.close()

    return jsonify({
        'message': 'Test and parameters added successfully',
        'recommended_test_id': recommended_test_id
    }), 201

# Profile page
#get user
@Receptionist_bp.route('/user/Receptionist/<int:id>', methods=['GET'])
def get_Receptionist(id):
    con = get_db_connection()
    cursor = con.cursor(dictionary=True)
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

#update user
@Receptionist_bp.route('/update/Receptionist/<int:user_id>', methods=['PUT'])
def update_Receptionist(user_id):
    data = request.get_json()

    con = get_db_connection()
    cursor = con.cursor(dictionary=True)

    cursor.execute("SELECT * FROM User WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    if not user:
        cursor.close()
        con.close()
        return jsonify({'message': 'User not found'}), 404

    # Use new values if provided, otherwise keep old values
    name = data.get('name', user['name'])
    profession = data.get('profession', user['profession'])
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

    con.commit()
    cursor.close()
    con.close()

    return jsonify({'message': 'User updated successfully'}), 200

@Receptionist_bp.route("/booked-slots", methods=["GET"])
def get_booked_slots():
    d_id = request.args.get("d_id")
    date = request.args.get("date")

    if not d_id or not date:
        return jsonify({"error": "Missing parameters"}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        #  Corrected SQL (table + column names)
        query = """
            SELECT time 
            FROM Appointment 
            WHERE doctor_id = %s 
              AND date = %s 
              AND status != 'cancelled'
        """
        cursor.execute(query, (d_id, date))
        results = cursor.fetchall()

        #  Format times safely
        booked_times = []
        for row in results:
            if "time" in row and row["time"]:
                # Convert MySQL TIME to string (e.g., "10:30")
                booked_times.append(str(row["time"])[:5])

        cursor.close()
        conn.close()

        return jsonify({"booked": booked_times})

    except Exception as e:
        print(" Error fetching booked slots:", e)
        return jsonify({"error": "Failed to fetch booked slots"}), 500


