from flask import Blueprint, request, jsonify
from Resources.db import get_db_connection
from datetime import date, datetime, time, timedelta
from flask_cors import CORS


User_bp = Blueprint('User', __name__)

# Enable CORS for this Blueprint
CORS(User_bp, resources={r"/*": {"origins": "*"}})

# Home Page

# get by id of last ten appointment
@User_bp.route('/api/bookings/last-ten-visits/<int:patient_id>', methods=["GET"])
def get_ten_appointments(patient_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    SELECT d.name AS doctor_name, 
           d.picture_path As doctor_path,
           a.id,          
           a.date,
           a.time,
           a.status
    FROM Appointment a
    JOIN User d ON a.doctor_id = d.id
    WHERE a.patient_id = %s
    ORDER BY a.date DESC, a.time DESC
    LIMIT 10;
    """

    cursor.execute(query, (patient_id,))
    results = cursor.fetchall()

    cursor.close()
    conn.close()

    # Convert MySQL types into JSON serializable strings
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

# Appointment Cancel
@User_bp.route('/app_Cancel/<int:app_id>', methods=['POST'])
def cancel_appointment(app_id):
    con = get_db_connection()
    cursor = con.cursor()

    try:
        cursor.execute("""
            UPDATE appointment 
            SET status = 'cancelled'
            WHERE id = %s
        """, (app_id,))

        con.commit()

    except Exception as e:
        con.rollback()
        return jsonify({
            'message': 'Error Canceling Appointment',
            'error': str(e),
            'details': 'Check if the appointment ID exists'
        }), 500

    finally:
        cursor.close()
        con.close()

    return jsonify({'message': 'Appointment cancelled successfully'})


# Appointment page  

# get by id of all previous appointment
@User_bp.route('/api/last-all-visits/<int:patient_id>', methods=["GET"])
def get_all_previous_appointments(patient_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    SELECT 
        -- Patient info
        p.picture_path AS patient_picture,
        p.name AS patient_name,
        p.age AS patient_age,

        -- Appointment info
        a.id,
        a.date,
        a.time,
        a.status,

        -- Doctor info
        d.picture_path AS doctor_picture,
        d.name AS doctor_name,
        doc.specialization AS doctor_specialization,
        doc.year_of_experience AS doctor_experience

    FROM Appointment a
    JOIN User p ON a.patient_id = p.id
    JOIN User d ON a.doctor_id = d.id
    JOIN Doctor doc ON d.id = doc.id  
    WHERE a.patient_id = %s
    ORDER BY a.date DESC, a.time DESC;
    """

    cursor.execute(query, (patient_id,))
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


# History page  

# get by id of all previous appointment which status is complete
@User_bp.route('/api/last-status_completed/<int:patient_id>', methods=["GET"])
def get_all_previous_status_completed_appointments(patient_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    SELECT 
        p.picture_path AS patient_picture,
        p.name AS patient_name,
        p.age AS patient_age,
        a.id ,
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
    WHERE a.patient_id = %s
    AND a.status = 'completed' ORDER BY a.date DESC, a.time DESC;
    """

    cursor.execute(query, (patient_id,))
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

# Profile page

# get user by id 
@User_bp.route('/user/<int:id>', methods=['GET'])
def get_user(id):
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

# update user by id 
@User_bp.route('/update/<int:user_id>', methods=['PUT'])
def update_user(user_id):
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
        (name, profession, email, phone_number,  gender,  age, picture_path, user_id)
    )

    con.commit()
    cursor.close()
    con.close()

    return jsonify({'message': 'User updated successfully'}), 200
