# 🏥 AI Healthcare Management System

A full-stack healthcare management platform built with **React, Flask, MySQL, and AI technologies**.
The system supports multiple hospital roles such as **Doctor, Nurse, Receptionist, and Patient**, and includes **AI-powered speech-to-text and NLP processing**.

---

## 🚀 Features

* 👨‍⚕️ Doctor Management
* 👩‍⚕️ Nurse Dashboard
* 🧑‍💼 Receptionist Panel
* 👤 Patient/User Portal
* 📅 Appointment Management
* 🎤 Speech to Text using Whisper
* 🤖 AI Text Processing using Transformers
* 🔐 Secure Login & OTP Authentication
* 📊 Dashboard and Reports

---

## 🛠 Tech Stack

### Frontend

* React (Vite)
* TailwindCSS
* React Router
* Axios
* Recharts

### Backend

* Flask
* MySQL
* Transformers (HuggingFace)
* OpenAI Whisper
* NLTK
* NumPy

---

## 📁 Project Structure

```
project
│
├── backend
│   ├── app.py
│   ├── Resources/
│   ├── Audio/
│   └── call_part_classifier/
│
├── frontend
│   ├── src/
│   ├── public/
│   └── package.json
│
├── requirements.txt
├── README.md
├── .gitignore
└── LICENSE
```

---

## ⚙️ Installation

### 1️⃣ Clone Repository

```bash
git clone https://github.com/yourusername/ai-healthcare-system.git
cd ai-healthcare-system
```

---

### 2️⃣ Backend Setup

```bash
pip install -r requirements.txt
cd backend
python app.py
```

Backend runs at:

```
http://localhost:5000
```

---

### 3️⃣ Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

```
http://localhost:5173
```

---

## 🎯 Future Improvements

* AI Medical Chatbot
* AI Diagnosis Suggestions
* Real-time Voice Consultation
* Hospital Analytics Dashboard

---

## 👨‍💻 Author

**SK**

---

## 📜 License

This project is licensed under the MIT License.
