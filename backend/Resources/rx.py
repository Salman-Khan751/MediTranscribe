from flask import Blueprint, request, jsonify
import numpy as np
import json
import re
import os
import warnings
from flask_cors import CORS
import nltk
from transformers import pipeline
from Resources.db import get_db_connection

# Suppress all TensorFlow logs and warnings
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'

# Suppress Python warnings
warnings.filterwarnings('ignore')

# Download sentence tokenizer (only first time)
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

rx_bp = Blueprint("rx", __name__)
CORS(rx_bp, resources={r"/*": {"origins": "*"}})

# ===== Load Hugging Face Model =====
classifier = pipeline(
    "text-classification",
    model="call_part_classifier",
    tokenizer="call_part_classifier"
)

# Define label classes based on your model's output
label_classes = ["RX", "recommended_test", "diagnostics", "clinical_notes", 
                 "cpt", "symptoms", "greeting", "question", "closing"]

# Tracked sections for edit counts (Task 1)
TRACKED_SECTIONS = ["RX", "recommended_test", "diagnostics", "clinical_notes", 
                    "cpt", "symptoms"]

def predict_texts(text_list):
    results = []
    
    for text in text_list:
        prediction = classifier(text)[0]  # Get first prediction
        label = prediction['label']
        confidence = prediction['score']
        
        results.append({"text": text, "label": label, "confidence": confidence})
    
    return results

# Utility: parse RX sentence into structured fields
def parse_rx_sentence(sentence: str):
    import re

    original_sentence = sentence.strip()
    s = original_sentence
    
    if not s:
        return {"med": "", "strength": "", "frequency": "", "dosage_instructions": ""}

    # ------------------------------------------------------
    # PRE-PROCESSING
    # ------------------------------------------------------
    s = re.sub(r'^\s*[Mm]edications?[\.\:\s]*', '', s)
    s = re.sub(r'\s+', ' ', s)

    s = re.sub(r'^\s*[\d\w]\.\s*', '', s)
    s = re.sub(r'^\s*[\•\-\*]\s*', '', s)

    s = re.sub(r'\b(\d+)\s*-\s*(\d+)\b', r'\1 to \2', s)

    number_words = {
        'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5',
        'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10'
    }
    for word, num in number_words.items():
        s = re.sub(r'\b' + word + r'\b', num, s, flags=re.I)

    # ------------------------------------------------------
    # ACTION WORD
    # ------------------------------------------------------
    action_verbs = r"Take|Use|Apply|Inhale|Administer|Inject|Give|Drink|Spray|Place|Insert|Rub"
    action_match = re.match(rf"^({action_verbs})\b", s, re.I)
    action_word = action_match.group(1) if action_match else ""
    if action_word:
        s = s[len(action_word):].strip()

    # ------------------------------------------------------
    # STRENGTH EXTRACTION
    # ------------------------------------------------------
    strength_patterns = [
        r"(\d+(?:\.\d+)?\s*(?:mg|mcg|μg|g|grams?|ml|mL|IU|units?|%|mEq))",
        r"((?:\w+(?:\s*,\s*\w+)*)\s+\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml))",
        r"(\d+(?:\.\d+)?\s*(?:mg|mcg|g)?\s*(?:tablet|tab|capsule|cap|pill|spray|puff|drop|patch)s?)",
        r"(\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?\s*(?:mg|mcg|g))",
        r"(\d+(?:\.\d+)?\s*%)",
        r"(\d+(?:\.\d+)?\s*mg\/ml)",
        r"(\d+(?:\.\d+)?\s*(?:milligrams?|grams?|milliliters?))",
    ]

    strength_text = ""
    for pattern in strength_patterns:
        match = re.search(pattern, s, re.I)
        if match:
            strength_text = match.group(1).strip()
            break

    # ------------------------------------------------------
    # FREQUENCY EXTRACTION
    # ------------------------------------------------------
    frequency_patterns = [
        r"\b(once|twice|thrice|three\s+times|four\s+times)\s+(?:daily|a\s+day|per\s+day)\b",
        r"\bevery\s+(?:\d+\s*)?(?:hours?|hrs?|days?|weeks?|months?|minutes?)\b",
        r"\b(?:in\s+the|at)\s+(?:morning|noon|afternoon|evening|night|bedtime)\b",
        r"\b(?:TID|BID|QID|QD|QOD|HS|AC|PC|PRN)\b",
        r"\b(?:after|before|with|during)\s+(?:meals?|breakfast|lunch|dinner|food)\b",
        r"\b(?:daily|weekly|monthly|nightly|weekdays|weekends)\b",
        r"\b(?:as\s+(?:needed|required|directed)|when\s+necessary|if\s+needed|for\s+symptoms)\b",
        r"\b\d+\s+times?\s+(?:daily|a\s+day|per\s+day)\b",
        r"\bfor\s+\d+\s*(?:days?|weeks?|months?)\b",
    ]

    frequency_text = ""
    for pattern in frequency_patterns:
        match = re.search(pattern, s, re.I)
        if match:
            frequency_text = match.group(0).strip()
            break

    # ------------------------------------------------------
    # DURATION
    # ------------------------------------------------------
    duration_patterns = [
        r"\bfor\s+(?:\d+\s*(?:days?|weeks?|months?)|a\s+week|two\s+weeks|one\s+month)\b",
        r"\b(?:\d+\s*(?:days?|weeks?|months?)|seven\s+days)\s+(?:course|treatment|therapy)\b",
        r"\b(?:continue|take)\s+for\s+\d+\s*(?:days?|weeks?)\b",
        r"\b\d+\s*(?:days?|weeks?|months?)\s+(?:course|treatment)\b",
    ]

    duration_text = ""
    for pattern in duration_patterns:
        match = re.search(pattern, s, re.I)
        if match:
            duration_text = match.group(0).strip()
            break

    # ------------------------------------------------------
    # QUANTITY (TABLETS, CAPSULES)
    # ------------------------------------------------------
    quantity_patterns = [
        r"\b(?:one|two|three|four|five|1|2|3|4|5)\s+(?:tablet|tab|capsule|cap|pill|spray|puff|drop)\b",
        r"\b\d+\s*(?:tablet|tab|capsule|cap|pill|spray|puff|drop)s?\b",
        r"\b\d+\s*-\s*\d+\s*(?:tablet|tab|capsule|cap|pill)s?\b",
        r"\bhalf\s+(?:a\s+)?(?:tablet|tab|capsule|pill)\b",
        r"\b\d+\s*(?:times?|x)\s+(?:daily|a\s+day)\b",
    ]

    quantity_text = ""
    for pattern in quantity_patterns:
        match = re.search(pattern, s, re.I)
        if match:
            quantity_text = match.group(0).strip()
            break

    # ------------------------------------------------------
    # MEDICINE NAME EXTRACTION
    # ------------------------------------------------------
    working_s = s
    for comp in [strength_text, frequency_text, duration_text, quantity_text, action_word]:
        if comp:
            working_s = re.sub(re.escape(comp), "", working_s, flags=re.I)

    working_s = re.sub(r'\s+', ' ', working_s).strip()
    working_s = re.sub(r'^[\s,]+|[\s,]+$', '', working_s)

    medicine_name = ""

    # Strategy 1
    if strength_text:
        pos = s.find(strength_text)
        if pos > 0:
            candidate = s[:pos].strip().rstrip(",;:-")
            if candidate and len(candidate) > 2:
                medicine_name = candidate

    # Strategy 2
    if not medicine_name:
        med_patterns = [
            r"^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s*,\s*[A-Z][a-z]+)*",
            r"[A-Z][a-z]+\s+(?:tablet|capsule|syrup|cream|ointment|inhaler|injection|drops)",
            r"(?:steam\s+inhalation|vitamin\s+[A-Z]|paracetamol|ibuprofen|aspirin|amoxicillin|cetirizine)",
            r"^[A-Z][a-z]+(?:\s+[a-z]+)*",
        ]
        for p in med_patterns:
            m = re.search(p, working_s, re.I)
            if m:
                medicine_name = m.group(0).strip()
                break

    # Strategy 3
    if not medicine_name:
        cleaned = re.sub(
            r'\b(take|use|apply|of|for|with|after|before|and|the|a|an)\b',
            '', working_s, flags=re.I
        )
        cleaned = re.sub(r'\s+', ' ', cleaned).strip()
        words = cleaned.split()
        medicine_name = cleaned if len(words) <= 3 else ' '.join(words[:3])

    # Special cases
    specials = {
        'steam': 'Steam inhalation',
        'inhal': 'Steam inhalation',
        'vitamin c': 'Vitamin C',
        'vit c': 'Vitamin C',
    }
    for key, val in specials.items():
        if key in working_s.lower():
            medicine_name = val
            break

    medicine_name = re.sub(r'[^\w\s,]', '', medicine_name).strip()
    medicine_name = re.sub(r'\s+', ' ', medicine_name)

    # ------------------------------------------------------
    # DOSAGE INSTRUCTIONS (YOUR FIXED BLOCK)
    # ------------------------------------------------------
    dosage_parts = []

    if quantity_text:
        qty = quantity_text.lower()
        qty = qty.replace("one tablet", "1 tablet")
        qty = qty.replace("one tab", "1 tablet")
        dosage_parts.append(qty)

    duration_clean = duration_text.strip(".") if duration_text else ""

    remainder = original_sentence
    for comp in [medicine_name, strength_text, frequency_text, duration_text, action_word]:
        if comp:
            remainder = re.sub(re.escape(comp), "", remainder, flags=re.I)

    remainder = re.sub(r'[,\.;]', ' ', remainder)
    remainder = re.sub(r'\s+', ' ', remainder).strip()

    if quantity_text:
        remainder = re.sub(r'\b(one|1)\s+tablet\b', '', remainder, flags=re.I)

    remainder = re.sub(r'\bfor\s+seven\s+days\b', '', remainder, flags=re.I)
    remainder = re.sub(r'\bfor\s+7\s+days\b', '', remainder, flags=re.I)

    if remainder and remainder not in dosage_parts:
        dosage_parts.append(remainder)

    if duration_clean:
        dosage_parts.append(duration_clean)

    dosage_instructions = " ".join(dosage_parts).strip()
    dosage_instructions = re.sub(r'\s+', ' ', dosage_instructions)

    dosage_instructions = dosage_instructions.replace("one tablet", "1 tablet")
    dosage_instructions = re.sub(r'\b(1 tablet)\s+\1\b', r'\1', dosage_instructions, flags=re.I)

    # Ensure duration only once
    if duration_text:
        dosage_instructions = re.sub(re.escape(duration_text), "", dosage_instructions, flags=re.I).strip()
        if not dosage_instructions.endswith(duration_text):
            dosage_instructions = f"{dosage_instructions} {duration_text}".strip()

    dosage_instructions = re.sub(r'\s+', ' ', dosage_instructions).strip()

    # ------------------------------------------------------
    # FINAL RETURN
    # ------------------------------------------------------
    return {
        "med": medicine_name.strip(),
        "strength": strength_text,
        "frequency": frequency_text,
        "dosage_instructions": dosage_instructions
    }


# ===== Task 1: Edit Report Functions =====
def calculate_sentence_counts(transcription_text):
    """Count sentences for each section from transcription"""
    if not transcription_text:
        return {}
    
    sentences = nltk.sent_tokenize(transcription_text.strip())
    sentences = [s.strip() for s in sentences if s.strip()]
    
    if not sentences:
        return {}
    
    predictions = predict_texts(sentences)
    sentence_counts = {section: 0 for section in TRACKED_SECTIONS}
    
    for pred in predictions:
        lbl = pred["label"]
        if lbl in sentence_counts:
            sentence_counts[lbl] += 1
    
    return sentence_counts

def update_sentence_counts_db(sentence_counts):
    """Update sentence_count in Edit table (ADD new counts to existing)"""
    conn = get_db_connection()
    cur = conn.cursor()
    
    try:
        for section, new_count in sentence_counts.items():
            if new_count > 0:
                # Get current sentence_count
                cur.execute("SELECT sentence_count FROM Edit WHERE Section = %s", (section,))
                result = cur.fetchone()
                
                if result:
                    current_count = result[0]
                    updated_count = current_count + new_count  # ADD to existing
                    
                    # Recalculate average based on new sentence_count
                    cur.execute("SELECT count FROM Edit WHERE Section = %s", (section,))
                    edit_count_result = cur.fetchone()
                    edit_count = edit_count_result[0] if edit_count_result else 0
                    
                    # Calculate new average: count / sentence_count
                    if updated_count > 0:
                        new_average = round(edit_count / updated_count, 2)
                    else:
                        new_average = 0
                    
                    cur.execute("""
                        UPDATE Edit 
                        SET sentence_count = %s,
                            Average = %s,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE Section = %s
                    """, (updated_count, new_average, section))
                else:
                    # Create new entry if doesn't exist
                    cur.execute("""
                        INSERT INTO Edit (Section, count, Doctor_count, last_doc_Id, Average, sentence_count)
                        VALUES (%s, 0, 0, NULL, 0, %s)
                    """, (section, new_count))
        
        conn.commit()
        
    except Exception as e:
        print(f"Error updating sentence counts: {e}")
        conn.rollback()
    finally:
        cur.close()
        conn.close()

def update_edit_counts_db(edited_sections, edit_counts, doc_id):
    """Update only edit counts (NOT sentence counts) when saving prescription"""
    conn = get_db_connection()
    cur = conn.cursor()
    
    try:
        for section, was_edited in edited_sections.items():
            if was_edited:
                edit_count = edit_counts.get(section, 1)
                
                cur.execute("SELECT count, Doctor_count, last_doc_Id, sentence_count FROM Edit WHERE Section = %s", (section,))
                result = cur.fetchone()
                
                if result:
                    current_count, current_doctor_count, current_last_doc_id, current_sentence_count = result
                    new_count = current_count + edit_count
                    
                    # Doctor_count logic
                    if current_last_doc_id is None:
                        new_doctor_count = 1
                        new_last_doc_id = doc_id
                    elif doc_id != current_last_doc_id:
                        new_doctor_count = current_doctor_count + 1
                        new_last_doc_id = doc_id
                    else:
                        new_doctor_count = current_doctor_count
                        new_last_doc_id = current_last_doc_id
                    
                    # Calculate average as count / sentence_count
                    if current_sentence_count > 0:
                        new_average = round(new_count / current_sentence_count, 2)
                    else:
                        new_average = 0
                    
                    # Update WITHOUT changing sentence_count
                    cur.execute("""
                        UPDATE Edit 
                        SET count = %s, 
                            Doctor_count = %s,
                            last_doc_Id = %s,
                            Average = %s,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE Section = %s
                    """, (new_count, new_doctor_count, new_last_doc_id, new_average, section))
                else:
                    # Create new entry if doesn't exist
                    cur.execute("""
                        INSERT INTO Edit (Section, count, Doctor_count, last_doc_Id, Average, sentence_count)
                        VALUES (%s, %s, 1, %s, %s, 0)
                    """, (section, edit_count, doc_id, 0.0))
                    
        conn.commit()
        
    except Exception as e:
        print(f"Error updating edit counts: {e}")
        conn.rollback()
    finally:
        cur.close()
        conn.close()


# ===== Task 3: Previous Data Pull Functions =====
def fetch_previous_appointment_data(appointment_id, patient_id):
    """Fetch previous appointment data for the same patient"""
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    
    previous_data = {
        "symptoms": [],
        "recommended_tests": [],
        "diagnostics": "",
        "medications": []
    }
    
    try:
        # Get the previous appointment for the same patient
        cur.execute("""
            SELECT a.id, a.date, a.mr_no
            FROM Appointment a
            WHERE a.patient_id = %s 
            AND a.id < %s 
            AND a.status = 'completed'
            ORDER BY a.date DESC, a.id DESC
            LIMIT 1
        """, (patient_id, appointment_id))
        
        prev_appointment = cur.fetchone()
        
        if prev_appointment:
            prev_appointment_id = prev_appointment['id']
            
            # 1. Fetch previous symptoms
            cur.execute("""
                SELECT s.symptom_description 
                FROM Symptom s
                JOIN Transcription t ON s.transcription_id = t.id
                WHERE t.appointment_id = %s
                ORDER BY s.created_at
            """, (prev_appointment_id,))
            
            symptoms = cur.fetchall()
            previous_data["symptoms"] = [s['symptom_description'] for s in symptoms if s['symptom_description']]
            
            # 2. Fetch previous recommended tests
            cur.execute("""
                SELECT t.recommended_test 
                FROM Transcription t
                WHERE t.appointment_id = %s 
                AND t.recommended_test IS NOT NULL
                ORDER BY t.created_at DESC
                LIMIT 1
            """, (prev_appointment_id,))
            
            test_result = cur.fetchone()
            if test_result and test_result['recommended_test']:
                tests = test_result['recommended_test'].split('\n')
                previous_data["recommended_tests"] = [test.strip() for test in tests if test.strip()]
            
            # 3. Fetch previous diagnostics
            cur.execute("""
                SELECT t.diagnostics 
                FROM Transcription t
                WHERE t.appointment_id = %s 
                AND t.diagnostics IS NOT NULL
                ORDER BY t.created_at DESC
                LIMIT 1
            """, (prev_appointment_id,))
            
            diag_result = cur.fetchone()
            if diag_result and diag_result['diagnostics']:
                previous_data["diagnostics"] = diag_result['diagnostics']
            
            # 4. Fetch previous medications
            cur.execute("""
                SELECT p.med, p.strength, p.frequency, p.dosage_instructions
                FROM Prescription p
                WHERE p.appointment_id = %s
                ORDER BY p.created_at
            """, (prev_appointment_id,))
            
            meds = cur.fetchall()
            previous_data["medications"] = [
                {
                    "med": m['med'],
                    "strength": m['strength'] or "",
                    "frequency": m['frequency'] or "",
                    "dosage_instructions": m['dosage_instructions'] or ""
                }
                for m in meds if m['med']
            ]
            
    except Exception as e:
        print(f"Error fetching previous appointment data: {e}")
    finally:
        conn.close()
    
    return previous_data


# ===== Main API Routes =====
@rx_bp.route("/api/predict-transcription", methods=["POST"])
def predict_transcription():
    data = request.get_json()
    appointment_id = data.get("appointment_id")
    
    if not appointment_id:
        return jsonify({"error": "appointment_id required"}), 400
    
    # Fetch transcription and patient info
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    
    # First, get patient_id for this appointment (Task 3)
    cur.execute("""
        SELECT patient_id FROM Appointment WHERE id = %s
    """, (appointment_id,))
    
    appointment_data = cur.fetchone()
    if not appointment_data:
        conn.close()
        return jsonify({"error": "Appointment not found"}), 404
    
    patient_id = appointment_data['patient_id']
    
    # Get transcription
    cur.execute("""
        SELECT id, Transcription FROM Transcription_Text
        WHERE appointment_id=%s ORDER BY created_at DESC LIMIT 1
    """, (appointment_id,))
    record = cur.fetchone()
    
    if not record:
        conn.close()
        return jsonify({"error": "No transcription found"}), 404

    text_id = record["id"]
    transcription = record["Transcription"] or ""
    conn.close()
    
    # ===== Task 1: Calculate sentence counts =====
    sentence_counts = calculate_sentence_counts(transcription)
    
    # ===== Task 1: Update sentence_count column (ADD to existing) =====
    update_sentence_counts_db(sentence_counts)
    
    # ===== Task 3: Check for previous data references =====
    contains_previous_data = False
    previous_data_phrases = [
        "previous symptoms", "previous test", "previous recommended test",
        "previous diagnostics", "previous medications", "previous rx", "previous prescription"
    ]
    
    transcription_lower = transcription.lower()
    for phrase in previous_data_phrases:
        if phrase in transcription_lower:
            contains_previous_data = True
            break
    
    # ===== Task 3: Fetch previous appointment data if needed =====
    previous_appointment_data = {}
    if contains_previous_data:
        previous_appointment_data = fetch_previous_appointment_data(appointment_id, patient_id)
    
    # Process transcription for predictions
    sentences = nltk.sent_tokenize(transcription.strip())
    sentences = [s.strip() for s in sentences if len(s.strip()) > 2]

    predictions = predict_texts(sentences)

    # Initialize result dict
    result = {
        "Text_id": text_id,
        "appointment_id": appointment_id,
        "sentence_counts": sentence_counts,  # Task 1
        "contains_previous_data": contains_previous_data,  # Task 3
        "previous_data_available": len(previous_appointment_data.get("medications", [])) > 0 or 
                                 len(previous_appointment_data.get("symptoms", [])) > 0 or
                                 len(previous_appointment_data.get("recommended_tests", [])) > 0 or
                                 previous_appointment_data.get("diagnostics"),  # Task 3
        "RX": [],
        "recommended_test": [],
        "diagnostics": [],
        "clinical_notes": [],
        "cpt": [],        
        "symptoms": [],
        "greeting": [],
        "question": [],
        "closing": [],
    }
    
    # Add previous data to result if available (Task 3)
    if contains_previous_data and previous_appointment_data:
        result["previous_data"] = previous_appointment_data

    # Categorize predictions
    for pred in predictions:
        lbl = pred["label"]
        txt = pred["text"]
        if lbl == "RX":
            # Handle multiple medications in one sentence from Whisper
            medications = []
            
            # Split by common medication separators in Whisper output
            separators = [r'\.\s+(?=[A-Z])', r';\s+', r',\s+and\s+', r',\s+(?=[A-Z][a-z])']
            current_text = txt
            split_occurred = False
            
            for sep in separators:
                parts = re.split(sep, current_text)
                if len(parts) > 1:
                    medications.extend([p.strip() for p in parts if p.strip()])
                    split_occurred = True
                    break
            
            if not split_occurred:
                medications = [txt]
            
            # Parse each medication
            for med_text in medications:
                if len(med_text.strip()) > 5:
                    parsed = parse_rx_sentence(med_text.strip())
                    if parsed["med"] and parsed["med"] != "Medication":
                        result["RX"].append(parsed)
        elif lbl.lower() in result:
            result[lbl.lower()].append(txt)
        else:
            result["clinical_notes"].append(txt)
    
    # ===== Task 3: Apply previous data if transcription contains references =====
    if "previous symptoms" in transcription_lower and previous_appointment_data.get("symptoms"):
        result["symptoms"] = previous_appointment_data["symptoms"]
    
    test_phrases = ["previous test", "previous recommended test", "same test"]
    if any(phrase in transcription_lower for phrase in test_phrases) and previous_appointment_data.get("recommended_tests"):
        result["recommended_test"] = previous_appointment_data["recommended_tests"]
    
    if "previous diagnostics" in transcription_lower and previous_appointment_data.get("diagnostics"):
        result["diagnostics"] = [previous_appointment_data["diagnostics"]]
    
    med_phrases = ["previous medications", "previous rx", "previous prescription", "same medications", "continue with your previous medications"]
    if any(phrase in transcription_lower for phrase in med_phrases) and previous_appointment_data.get("medications"):
        result["RX"] = previous_appointment_data["medications"]

    return jsonify(result), 200


@rx_bp.route("/api/save-prescription", methods=["POST"])
def save_prescription():
    try:
        payload = request.get_json() or {}
        print("Received payload:", payload)
        
        data = payload.get("data", {}) or {}
        appointment_id = payload.get("appointment_id")
        edit_sections = payload.get("edit_sections", {}) or {}
        edit_counts = payload.get("edit_counts", {}) or {}
        doc_id = payload.get("doc_id")
        
        if not appointment_id:
            return jsonify({"error": "appointment_id required"}), 400
        
        if not doc_id:
            return jsonify({"error": "doc_id required for tracking edits"}), 400

        # ===== Task 1: Update edit counts (but NOT sentence counts) =====
        if edit_sections:
            tracked_sections = {}
            tracked_counts = {}
            
            for section in TRACKED_SECTIONS:
                if edit_sections.get(section, False):
                    tracked_sections[section] = True
                    tracked_counts[section] = edit_counts.get(section, 1)
            
            if tracked_sections:
                update_edit_counts_db(tracked_sections, tracked_counts, doc_id)
        
        # ===== Save prescription data =====
        def clean_value(v):
            if v is None:
                return None
            if isinstance(v, str):
                vv = v.strip()
                return vv if vv != "" else None
            return v
        
        conn = get_db_connection()
        cur = conn.cursor()
        
        try:
            # Get or create transcription record
            cur.execute("SELECT id FROM Transcription WHERE appointment_id=%s ORDER BY created_at DESC LIMIT 1", 
                       (appointment_id,))
            existing = cur.fetchone()
            
            if existing:
                trans_id = existing[0]
                cur.execute("""
                    UPDATE Transcription SET 
                        recommended_test=%s, diagnostics=%s, clinical_notes=%s, cpt=%s
                    WHERE id=%s
                """, (
                    clean_value(data.get("recommended_test")),
                    clean_value(data.get("diagnostics")),
                    clean_value(data.get("clinical_notes")),
                    clean_value(data.get("cpt")),
                    trans_id
                ))
            else:
                cur.execute("""
                    INSERT INTO Transcription (appointment_id, recommended_test, diagnostics, 
                                               clinical_notes, cpt)
                    VALUES (%s,%s,%s,%s,%s)
                """, (
                    appointment_id,
                    clean_value(data.get("recommended_test")),
                    clean_value(data.get("diagnostics")),
                    clean_value(data.get("clinical_notes")),
                    clean_value(data.get("cpt"))
                ))
                trans_id = cur.lastrowid
            
            # Save symptoms
            symptoms = data.get("symptoms", "")
            if symptoms:
                if isinstance(symptoms, str):
                    symptoms_list = [s.strip() for s in symptoms.split("\n") if s.strip()]
                else:
                    symptoms_list = symptoms if isinstance(symptoms, list) else []
                
                cur.execute("DELETE FROM Symptom WHERE transcription_id=%s", (trans_id,))
                for symptom in symptoms_list:
                    if symptom and isinstance(symptom, str) and symptom.strip():
                        cur.execute("INSERT INTO Symptom (transcription_id, symptom_description) VALUES (%s,%s)", 
                                   (trans_id, symptom.strip()))
            
            # Save medications
            meds = data.get("medications", [])
            cur.execute("DELETE FROM Prescription WHERE appointment_id=%s", (appointment_id,))
            
            for med in meds:
                if isinstance(med, dict) and med.get("med", "").strip():
                    cur.execute("""
                        INSERT INTO Prescription (appointment_id, med, strength, frequency, dosage_instructions)
                        VALUES (%s,%s,%s,%s,%s)
                    """, (
                        appointment_id,
                        med["med"].strip(),
                        med.get("strength") or None,
                        med.get("frequency") or None,
                        med.get("dosage_instructions") or None
                    ))
            
            # Update appointment status
            cur.execute("UPDATE Appointment SET status='completed' WHERE id=%s", (appointment_id,))
            
            conn.commit()
            
            return jsonify({
                "status": "ok",
                "message": "Prescription saved successfully",
                "appointment_id": appointment_id
            }), 200
            
        except Exception as e:
            conn.rollback()
            print(f"Database error in save_prescription: {str(e)}")
            return jsonify({"error": f"Database error: {str(e)}"}), 500
        finally:
            conn.close()
            
    except Exception as e:
        print(f"General error in save_prescription: {str(e)}")
        return jsonify({"error": f"Server error: {str(e)}"}), 500


# ===== Task 2: Rating Functions =====
@rx_bp.route("/api/submit-rating", methods=["POST"])
def submit_rating():
    """Submit ratings for prescription sections and update Rating table"""
    data = request.get_json()
    ratings = data.get("ratings", {})
    
    if not ratings:
        return jsonify({"error": "No ratings provided"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    
    try:
        for section, rating_value in ratings.items():
            if rating_value > 0:  # Only process if user gave a rating (1-5)
                # Check if section exists in Rating table
                cur.execute(
                    "SELECT * FROM Rating WHERE Sections = %s",
                    (section,)
                )
                existing_record = cur.fetchone()
                
                if existing_record:
                    # Update existing record
                    new_rating = existing_record['Rating'] + rating_value
                    new_doctor_rate = existing_record['Doctor_rate'] + 1
                    new_average = new_rating / new_doctor_rate
                    
                    cur.execute(
                        """
                        UPDATE Rating 
                        SET Rating = %s, Doctor_rate = %s, Average = %s, 
                            updated_at = CURRENT_TIMESTAMP
                        WHERE Sections = %s
                        """,
                        (new_rating, new_doctor_rate, new_average, section)
                    )
                else:
                    # Insert new record
                    cur.execute(
                        """
                        INSERT INTO Rating (Sections, Rating, Doctor_rate, Average)
                        VALUES (%s, %s, %s, %s)
                        """,
                        (section, rating_value, 1, rating_value)
                    )
        
        conn.commit()
        return jsonify({"status": "success", "message": "Ratings submitted successfully"}), 200
        
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()


@rx_bp.route("/api/get-rating-stats", methods=["GET"])
def get_rating_stats():
    """Get current rating statistics for all sections"""
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    
    try:
        cur.execute("SELECT * FROM Rating ORDER BY Sections")
        ratings = cur.fetchall()
        
        # Ensure all sections exist with default values if not in DB
        all_sections = ["RX", "recommended_test", "diagnostics", "clinical_notes", "cpt", "symptoms"]
        section_map = {r['Sections']: r for r in ratings}
        
        result = []
        for section in all_sections:
            if section in section_map:
                result.append(section_map[section])
            else:
                # Create default entry for section not yet rated
                result.append({
                    "id": None,
                    "Sections": section,
                    "Rating": 0,
                    "Doctor_rate": 0,
                    "Average": 0,
                    "created_at": None,
                    "updated_at": None
                })
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        conn.close()


# ===== Task 1: Edit Report Additional APIs =====
@rx_bp.route("/api/get-edit-stats", methods=["GET"])
def get_edit_stats():
    """Get edit statistics including sentence counts"""
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    
    try:
        cur.execute("""
            SELECT Section, sentence_count, count, Doctor_count, 
                   last_doc_Id, Average, created_at, updated_at 
            FROM Edit 
            ORDER BY Section
        """)
        stats = cur.fetchall()
        
        return jsonify({
            "success": True,
            "stats": stats
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cur.close()
        conn.close()


@rx_bp.route("/api/initialize-edit-table", methods=["POST"])
def initialize_edit_table_route():
    """Initialize the Edit table with all tracked sections"""
    conn = get_db_connection()
    cur = conn.cursor()
    
    try:
        for section in TRACKED_SECTIONS:
            # Check if section exists
            cur.execute("SELECT COUNT(*) FROM Edit WHERE Section = %s", (section,))
            exists = cur.fetchone()[0]
            
            if not exists:
                cur.execute("""
                    INSERT INTO Edit (Section, count, Doctor_count, last_doc_Id, Average, sentence_count)
                    VALUES (%s, 0, 0, NULL, 0, 0)
                """, (section,))
        
        conn.commit()
        
        return jsonify({
            "success": True,
            "message": "Edit table initialized successfully"
        }), 200
        
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cur.close()
        conn.close()


# ===== Keep other existing routes from original code =====
@rx_bp.route("/rx_repeated", methods=['GET'])            
def Repeated():
    data1 = request.args.get('id1')
    data2 = request.args.get('id2')
    appointment_id = request.args.get('appointment_id')
    
    # Your existing implementation here
    return "yes", 200