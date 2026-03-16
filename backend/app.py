from flask_cors import CORS
from flask import Flask

from Resources.User import User_bp
from Resources.Nurse import Nurse_bp
from Resources.Receptionist import Receptionist_bp
from Resources.Doctor import Doctor_bp
from Resources.Login import Login_bp
from Resources.Signup import Signup_bp
from Resources.Forget_Password import Forget_Password_bp
from Resources.audio_to_text import audio_to_text_bp
from Resources.prescription import prescription_bp
from Resources.Landing_Page import Landing_Page_bp
from Resources.rx import rx_bp
from Resources.Task import Task_bp
from Resources.AllQuery import AllQuery_bp
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

import warnings
warnings.filterwarnings("ignore")

app=Flask(__name__)
#  Enable CORS for React frontend
CORS(app, resources={r"/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]}}) 
# Register Blueprints
app.register_blueprint(User_bp)
app.register_blueprint(Nurse_bp)
app.register_blueprint(Receptionist_bp)
app.register_blueprint(Doctor_bp)
app.register_blueprint(Login_bp)
app.register_blueprint(Signup_bp)
app.register_blueprint(Forget_Password_bp)
app.register_blueprint(audio_to_text_bp)
app.register_blueprint(prescription_bp)
app.register_blueprint(Landing_Page_bp)
app.register_blueprint(rx_bp)
app.register_blueprint(Task_bp)
app.register_blueprint(AllQuery_bp)


if __name__ == '__main__':
    app.run(host="0.0.0.0",port=5000,debug=True)
