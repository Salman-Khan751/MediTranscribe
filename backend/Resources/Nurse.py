from flask import Blueprint, jsonify, request
from Resources.db import get_db_connection
from datetime import date, datetime, time, timedelta
from flask_cors import CORS

Nurse_bp = Blueprint('Nurse', __name__)

# Home page 

#get all pending appoinments
@Nurse_bp.route("/appointments/pending/today", methods=["GET"])
def get_pending_appointments_today():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    today = date.today()

    query = """
    SELECT 
        p.picture_path AS patient_picture,
        p.name AS patient_name,
        p.age AS patient_age,
        p.gender AS patient_gender,  
        a.id,
        a.status AS status,
        a.date,
        a.time,
        a.mr_no,
        d.picture_path AS doctor_picture,
        d.name AS doctor_name
    FROM Appointment a
    JOIN User p ON a.patient_id = p.id
    JOIN User d ON a.doctor_id = d.id
    WHERE a.date = %s AND a.status = 'pending';
    """

    cursor.execute(query, (today,))
    results = cursor.fetchall()

    cursor.close()
    conn.close()

    # Convert MySQL types into JSON serializable strings
    for row in results:
        # Convert DATE string
        if isinstance(row.get("date"), (date, datetime)):
            row["date"] = row["date"].strftime("%Y-%m-%d")

        # Convert TIME (could be timedelta or time)  string
        if isinstance(row.get("time"), time):
            row["time"] = row["time"].strftime("%H:%M:%S")
        elif isinstance(row.get("time"), timedelta):
            total_seconds = row["time"].seconds
            hours = total_seconds // 3600
            minutes = (total_seconds % 3600) // 60
            seconds = total_seconds % 60
            row["time"] = f"{hours:02}:{minutes:02}:{seconds:02}"

    return jsonify(results)

#Add vitals page 

#add vitals and update the status pending to active
@Nurse_bp.route('/add_vitals', methods=['POST'])
def add_vital():
    data = request.get_json()

    appointment_id = data.get('appointment_id')
    nurse_id = data.get('nurse_id')
    bp_systolic = data.get('BP_systolic')
    bp_diastolic = data.get('BP_diastolic') 
    weight = data.get('weight')
    temperature = data.get('temperature')    
    #  Check required fields properly
    if any(v is None for v in [appointment_id, nurse_id, bp_systolic, bp_diastolic, weight, temperature]):
        return jsonify({
            'message': 'Missing required fields', 
            'required_fields': ['appointment_id', 'nurse_id', 'BP_systolic', 'BP_diastolic', 'weight', 'temperature']
        }), 400

    con = get_db_connection()
    cursor = con.cursor()

    try:    
        cursor.execute("""
            INSERT INTO Vital (appointment_id, nurse_id, BP_diastolic, BP_systolic, weight, temperature)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (appointment_id, nurse_id, bp_diastolic, bp_systolic, weight, temperature))

        cursor.execute("""
            UPDATE appointment 
            SET status = 'active' 
            WHERE id = %s
        """, (appointment_id,))


        con.commit()

    except Exception as e:
        con.rollback()
        return jsonify({
            'message': 'Error adding vital', 
            'error': str(e),
            'details': 'Check if IDs exist in related tables'
        }), 500

    finally:
        cursor.close()
        con.close()

    return jsonify({'message': 'Vitals added successfully'})

#Profile page

#get user by id 
@Nurse_bp.route('/user/<int:id>', methods=['GET'])
def get_user(id):
    con = get_db_connection()
    cursor = con.cursor(dictionary=True)
    cursor.execute("SELECT * FROM User WHERE id = %s", (id,))
    user = cursor.fetchone()
    cursor.close()
    con.close()

    if not user:
        return jsonify({'message': 'User not found'}), 404

    user.pop("password_hash", None)
    user.pop("salt", None)    
    return jsonify(user), 200

#update the user by id
@Nurse_bp.route('/update_user', methods=['PUT'])
def update_user():
    data = request.get_json()
    user_id = data.get('id')

    if not user_id:
        return jsonify({'message': 'User ID is required'}), 400

    con = get_db_connection()
    cursor = con.cursor(dictionary=True)

    cursor.execute("SELECT * FROM User WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    if not user:
        cursor.close()
        con.close()
        return jsonify({'message': 'User not found'}), 404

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
        (name, profession, email, phone_number, gender, age,
         picture_path, user_id)
    )

    con.commit()
    cursor.close()
    con.close()

    return jsonify({'message': 'User updated successfully'}), 200