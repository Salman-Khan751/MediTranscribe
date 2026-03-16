import React, { useState, useContext } from "react";
import axios from "axios"; //  import axios
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "react-hot-toast"; 

const Signup = () => {
  const { setAToken, setRole, setUserId, API_BASE } = useContext(AppContext);

  const [state, setState] = useState("Sign Up");

  const [name, setName] = useState("");
  const [profession, setProfession] = useState("Patient");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      let res, data;

      if (state === "Sign Up") {
        res = await axios.post(`${API_BASE}/signup`, {
          name,
          profession,
          email,
          password,
        });
        data = res.data;

        if (data.success) {
          toast.success("Account created. Please login.")          
          setState("Login");
        } else {
          toast(data.message || "Signup failed.")          
        }
      } else if (state === "Login") {
        res = await axios.post(`${API_BASE}/login`, { email, password });
        data = res.data;

        if (data.success) {
          toast(`Welcome ${data.user.name}`)          
          const token = `token-${data.user.id}`;
          setAToken(token);
          setUserId(data.user.id);
          setRole(data.user.profession);
          localStorage.setItem("aToken", token);
          localStorage.setItem("userId", data.user.id)
          localStorage.setItem("role", data.user.profession);
        } else {
          toast(data.message || "Login failed.")          
        }
      } else if (state === "Forgot Password") {
        res = await axios.post(`${API_BASE}/forgot-password`, { email });
        data = res.data;

        if (data.success) {        
          if (data.otp)  toast(`OTP (debug): ${data.otp}`);
          else toast("If this email exists, an OTP was sent.");
          setState("Reset Password");
        } else {
          toast(data.message || "Could not send OTP.")
        }
      } else if (state === "Reset Password") {
        res = await axios.post(`${API_BASE}/reset-password`, {
          email,
          otp,
          new_password: newPassword,
        });
        data = res.data;

        if (data.success) {
          toast.success("Password reset successful. Login with new password.")          
          setState("Login");
          setPassword("");
          setNewPassword("");
          setOtp("");
        } else {
          toast(data.message || "Reset failed.")          
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error. Check backend is running.")      
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="min-h-[80vh] flex items-center" onSubmit={onSubmitHandler}>
      <div className="flex flex-col gap-3 m-auto items-start p-8 min-w-[340px] sm:min-w-96 border rounded-xl text-zinc-600 text-sm shadow-lg">
        <img
          className="ml-16 w-40 sm:w-44 cursor-pointer"
          src={assets.logo}
          alt="Logo"
          onClick={() => setState("Login")}
        />

        <p className="text-2xl font-semibold">
          {state === "Sign Up"
            ? "Create Account"
            : state === "Login"
              ? "Login"
              : state === "Forgot Password"
                ? "Forgot Password"
                : "Reset Password"}
        </p>

        {state === "Sign Up" && <p>Please signupt</p>}
        {state === "Login" && <p>Please login</p>}
        {state === "Forgot Password" && <p>Enter your email to receive OTP</p>}
        {state === "Reset Password" && <p>Enter OTP and set a new password</p>}

        {state === "Sign Up" && (
          <div className="w-full">
            <p>Full Name</p>
            <input
              className="border border-zinc-300 rounded w-full p-2 mt-1"
              type="text"
              onChange={(e) => setName(e.target.value)}
              value={name}
              required
            />
          </div>
        )}

        {state === "Sign Up" && (
          <div className="w-full">
            <p>Profession</p>
            <select
              className="border border-zinc-300 rounded w-full p-2 mt-1"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
            >
              <option>Patient</option>
              <option>Doctor</option>
              <option>Nurse</option>
              <option>Receptionist</option>
            </select>
          </div>
        )}

        {state !== "Reset Password" && (
          <div className="w-full">
            <p>Email</p>
            <input
              className="border border-zinc-300 rounded w-full p-2 mt-1"
              type="email"
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              required
            />
          </div>
        )}

        {(state === "Sign Up" || state === "Login") && (
          <div className="w-full">
            <p>Password</p>
            <div className="relative">
              <input
                className="border border-zinc-300 rounded w-full p-2 mt-1 pr-10"
                type={showPassword ? "text" : "password"}
                onChange={(e) => setPassword(e.target.value)}
                value={password}
                required
              />
              <span
                className="absolute right-3 top-1/2 transform -translate-y-1 cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={18} className="text-zinc-500" />
                ) : (
                  <Eye size={18} className="text-zinc-500" />
                )}
              </span>
            </div>
          </div>
        )}

        {state === "Login" && (
          <p
            className="text-primary underline cursor-pointer text-sm"
            onClick={() => setState("Forgot Password")}
          >
            Forgot Password?
          </p>
        )}

        {state === "Reset Password" && (
          <>
            <div className="w-full">
              <p>Enter OTP</p>
              <input
                className="border border-zinc-300 rounded w-full p-2 mt-1"
                type="text"
                onChange={(e) => setOtp(e.target.value)}
                value={otp}
                required
              />
            </div>
            <div className="w-full">
              <p>New Password</p>
              <div className="relative">
                <input
                  className="border border-zinc-300 rounded w-full p-2 mt-1 pr-10"
                  type={showNewPassword ? "text" : "password"}
                  onChange={(e) => setNewPassword(e.target.value)}
                  value={newPassword}
                  required
                />
                <span
                  className="absolute right-3 top-1/2 transform -translate-y-1 cursor-pointer"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? (
                    <EyeOff size={18} className="text-zinc-500" />
                  ) : (
                    <Eye size={18} className="text-zinc-500" />
                  )}
                </span>
              </div>
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className="bg-primary text-white w-full py-2 rounded-md text-base"
        >
          {loading
            ? "Please wait..."
            : state === "Sign Up"
              ? "Create Account"
              : state === "Login"
                ? "Login"
                : state === "Forgot Password"
                  ? "Send OTP"
                  : "Reset Password"}
        </button>

        {state === "Sign Up" && (
          <p>
            Already have an account?{" "}
            <span
              onClick={() => setState("Login")}
              className="text-primary underline cursor-pointer"
            >
              Login here
            </span>
          </p>
        )}
        {state === "Login" && (
          <p>
            Create a new account?{" "}
            <span
              onClick={() => setState("Sign Up")}
              className="text-primary underline cursor-pointer"
            >
              Click here
            </span>
          </p>
        )}
        {(state === "Forgot Password" || state === "Reset Password") && (
          <p>
            Back to Login?{" "}
            <span
              onClick={() => setState("Login")}
              className="text-primary underline cursor-pointer"
            >
              Click here
            </span>
          </p>
        )}
      </div>
    </form>
  );
};

export default Signup;
