from flask import Blueprint, request, jsonify
from Resources.db import get_db_connection
from datetime import date, datetime, time, timedelta
from flask_cors import CORS

Landing_Page_bp = Blueprint('Landing_Page', __name__)

# TopDoctors Page
@Landing_Page_bp.route('/api/doctor/all', methods=["GET"])
def get_doctor():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    query = """
    select d.id ,
    d.name as doctor_name,
    d.picture_path as doctor_picture_path,
    doc.specialization as doctor_specialization
    from user d join doctor doc on d.id=doc.id;
    """
    cursor.execute(query,)
    results = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(results)

@Landing_Page_bp.route("/specialization/menu", methods=["GET"])
def get_all_specialization():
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



