from flask import Blueprint, request, jsonify
from Resources.db import get_db_connection
from Resources.helpers import verify_password

Login_bp = Blueprint("login", __name__)

@Login_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({'success': False, 'message': 'Email and password are required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id, name, password_hash, salt, profession FROM user WHERE email = %s", (email,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if not user or not verify_password(password, user['salt'], user['password_hash']):
        return jsonify({'success': False, 'message': 'Invalid credentials.'}), 401

    return jsonify({
        'success': True,
        'message': 'Login successful.',
        'user': {'id': user['id'], 'name': user['name'], 'profession': user['profession']}
    })
