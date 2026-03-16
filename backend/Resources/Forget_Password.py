from flask import Blueprint, request, jsonify
from Resources.db import get_db_connection
from Resources.helpers import generate_otp, hash_otp, hash_password
import hashlib, binascii
from datetime import datetime, timedelta

Forget_Password_bp = Blueprint("forget_password", __name__)

@Forget_Password_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    if not email:
        return jsonify({'success': False, 'message': 'Email is required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id FROM user WHERE email = %s", (email,))
    if not cursor.fetchone():
        cursor.close()
        conn.close()
        return jsonify({'success': True, 'message': 'If this email exists, an OTP was sent.'})

    otp = generate_otp()
    otp_salt, otp_hash = hash_otp(otp)
    expires_at = datetime.utcnow() + timedelta(minutes=10)

    cursor.execute(
        "INSERT INTO PasswordReset (email, otp_hash, otp_salt, expires_at) VALUES (%s,%s,%s,%s)",
        (email, otp_hash, otp_salt, expires_at.strftime('%Y-%m-%d %H:%M:%S'))
    )

    cursor.close()
    conn.close()

    return jsonify({'success': True, 'message': 'OTP generated.', 'otp': otp})  # in real-world, email it!

@Forget_Password_bp.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    otp = (data.get('otp') or '').strip()
    new_password = data.get('new_password') or ''

    if not email or not otp or not new_password:
        return jsonify({'success': False, 'message': 'Email, OTP and new password are required.'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute(
        "SELECT id, otp_hash, otp_salt, expires_at, used FROM PasswordReset WHERE email = %s AND used = 0 ORDER BY created_at DESC LIMIT 1",
        (email,)
    )
    row = cursor.fetchone()

    if not row:
        cursor.close()
        conn.close()
        return jsonify({'success': False, 'message': 'No valid OTP found or it has been used.'}), 400

    expires_at = row['expires_at']
    if isinstance(expires_at, str):
        expires_at = datetime.strptime(expires_at, '%Y-%m-%d %H:%M:%S')

    if datetime.utcnow() > expires_at:
        cursor.close()
        conn.close()
        return jsonify({'success': False, 'message': 'OTP expired.'}), 400

    salt = binascii.unhexlify(row['otp_salt'])
    derived = hashlib.pbkdf2_hmac('sha256', otp.encode('utf-8'), salt, 100000)
    if binascii.hexlify(derived).decode() != row['otp_hash']:
        cursor.close()
        conn.close()
        return jsonify({'success': False, 'message': 'Invalid OTP.'}), 400

    new_salt_hex, new_pwd_hash_hex = hash_password(new_password)
    cursor.execute("UPDATE user SET password_hash = %s, salt = %s WHERE email = %s",
                   (new_pwd_hash_hex, new_salt_hex, email))
    cursor.execute("UPDATE PasswordReset SET used = 1 WHERE id = %s", (row['id'],))

    cursor.close()
    conn.close()
    return jsonify({'success': True, 'message': 'Password reset successfully.'})
