import React, { useState, useContext } from "react";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import { Eye, EyeOff } from "lucide-react";
import axios from "axios";
import { toast } from "react-hot-toast"; 

const Login = () => {
  const { setAToken, setUserId, setRole, API_BASE } = useContext(AppContext);

  const [state, setState] = useState("Login"); // "Login" | "Forgot Password" | "Reset Password"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // toggle password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      let res, data;

      if (state === "Login") {
        res = await axios.post(`${API_BASE}/login`, { email, password });
        data = res.data;

        if (data.success) {
          toast.success(`Welcome ${data.user.name}`)          
          const token = `token-${data.user.id}`;
          setAToken(token);
          setRole(data.user.profession);
          setUserId(data.user.id);
          localStorage.setItem("userId",data.user.id)
          localStorage.setItem("aToken", token);
          localStorage.setItem("role", data.user.profession);
        } else {
          toast(data.message || "Login failed.");          
        }
      } else if (state === "Forgot Password") {
        res = await axios.post(`${API_BASE}/forgot-password`, { email });
        data = res.data;

        if (data.success) {
          if (data.otp) alert(`OTP (debug): ${data.otp}`);
          else alert("If this email exists, an OTP was sent.");
          setState("Reset Password");
        } else {
          toast(data.message || "Could not send OTP.");           
        }
      } else if (state === "Reset Password") {
        res = await axios.post(`${API_BASE}/reset-password`, {
          email,
          otp,
          new_password: newPassword,
        });
        data = res.data;

        if (data.success) {
          toast.success("Password reset successful. Login with new password."); 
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
          {state === "Login"
            ? "Login"
            : state === "Forgot Password"
            ? "Forgot Password"
            : "Reset Password"}
        </p>

        {state === "Login" && <p>Please login</p>}
        {state === "Forgot Password" && <p>Enter your email to receive OTP</p>}
        {state === "Reset Password" && <p>Enter OTP and set a new password</p>}

        {/* Email */}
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

        {/* Password (login only) */}
        {state === "Login" && (
          <div className="w-full relative">
            <p>Password</p>
            <input
              className="border border-zinc-300 rounded w-full p-2 mt-1 pr-10"
              type={showPassword ? "text" : "password"}
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              required
            />
            <span
              className="absolute right-3 top-[38px] cursor-pointer text-zinc-500"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </span>
          </div>
        )}

        {/* Forgot password link */}
        {state === "Login" && (
          <p
            className="text-primary underline cursor-pointer text-sm"
            onClick={() => setState("Forgot Password")}
          >
            Forgot Password?
          </p>
        )}

        {/* OTP + New Password (reset only) */}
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
            <div className="w-full relative">
              <p>New Password</p>
              <input
                className="border border-zinc-300 rounded w-full p-2 mt-1 pr-10"
                type={showNewPassword ? "text" : "password"}
                onChange={(e) => setNewPassword(e.target.value)}
                value={newPassword}
                required
              />
              <span
                className="absolute right-3 top-[38px] cursor-pointer text-zinc-500"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </span>
            </div>
          </>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="bg-primary text-white w-full py-2 rounded-md text-base"
        >
          {loading
            ? "Please wait..."
            : state === "Login"
            ? "Login"
            : state === "Forgot Password"
            ? "Send OTP"
            : "Reset Password"}
        </button>

        {/* Back to login link */}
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

export default Login;
