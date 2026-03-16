from flask import Blueprint, request, jsonify
from Resources.db import get_db_connection
from Resources.helpers import hash_password

Signup_bp = Blueprint("signup", __name__)

@Signup_bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    profession = data.get('profession', 'Patient').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not name or not email or not password:
        return jsonify({'success': False, 'message': 'Name, email and password are required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT id FROM user WHERE email = %s", (email,))
    if cursor.fetchone():
        cursor.close()
        conn.close()
        return jsonify({'success': False, 'message': 'Email already registered.'}), 400

    salt_hex, pwd_hash_hex = hash_password(password)

    cursor.execute(
        "INSERT INTO user (name, profession, email, password_hash, salt) VALUES (%s,%s,%s,%s,%s)",
        (name, profession, email, pwd_hash_hex, salt_hex)
    )

    cursor.close()
    conn.close()
    return jsonify({'success': True, 'message': 'User registered successfully.'})
