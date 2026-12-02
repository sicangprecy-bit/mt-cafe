
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";

import {
  Coffee,
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import { API_ORIGIN } from "../config";

const API_URL = API_ORIGIN;

interface ApiResponse {
  success: boolean;
  message?: string;
  resetToken?: string;
}

type Step = "email" | "otp" | "password" | "success";

async function readResponse(response: Response): Promise<ApiResponse> {
  const responseText = await response.text();

  let data: ApiResponse;

  try {
    data = JSON.parse(responseText);
  } catch {
    console.error("Non-JSON server response:", {
      url: response.url,
      status: response.status,
      response: responseText,
    });

    throw new Error(
      "The backend returned an invalid response. Please try again later."
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("email");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // ==========================================
  // SEND PASSWORD RESET OTP
  // ==========================================

  const handleSendOtp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
          }),
        }
      );

      const data = await readResponse(response);

      setEmail(cleanEmail);
      setStep("otp");

      setSuccessMessage(
        data.message ||
          "If an account exists with this email, a verification code has been sent."
      );
    } catch (error) {
      console.error("Forgot password error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // VERIFY PASSWORD RESET OTP
  // ==========================================

  const handleVerifyOtp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setErrorMessage("Please enter a valid 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/verify-reset-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            otp,
          }),
        }
      );

      const data = await readResponse(response);

      if (!data.resetToken) {
        throw new Error(
          "The server did not return a password reset token."
        );
      }

      setResetToken(data.resetToken);
      setStep("password");

      setSuccessMessage(
        data.message ||
          "Verification successful. You can now change your password."
      );
    } catch (error) {
      console.error("OTP verification error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to verify your code."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // RESEND OTP
  // ==========================================

  const handleResendOtp = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    try {
      setResending(true);

      const response = await fetch(
        `${API_URL}/api/auth/resend-reset-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
          }),
        }
      );

      const data = await readResponse(response);

      setSuccessMessage(
        data.message || "A new verification code has been requested."
      );
    } catch (error) {
      console.error("Resend OTP error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to resend verification code."
      );
    } finally {
      setResending(false);
    }
  };

  // ==========================================
  // RESET PASSWORD
  // ==========================================

  const handleResetPassword = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!resetToken) {
      setErrorMessage(
        "Your verification session has expired. Please start again."
      );
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setErrorMessage(
        "Your password must contain between 8 and 72 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            resetToken,
            newPassword,
          }),
        }
      );

      const data = await readResponse(response);

      setResetToken("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");

      setStep("success");

      setSuccessMessage(
        data.message || "Your password has been reset successfully."
      );
    } catch (error) {
      console.error("Password reset error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to reset your password."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // NAVIGATION
  // ==========================================

  const backToEmail = () => {
    setStep("email");
    setOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setErrorMessage("");
    setSuccessMessage("");
  };

  const backToOtp = () => {
    setStep("otp");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setErrorMessage("");
    setSuccessMessage("");
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <section className="min-h-screen bg-[#171717] md:bg-white flex items-stretch md:items-center justify-center px-0 py-0 md:px-4 md:py-20 overflow-hidden">

      <div className="w-full max-w-6xl flex flex-col md:grid md:grid-cols-2 bg-transparent md:bg-white md:rounded-3xl overflow-hidden md:shadow-2xl md:border md:border-gray-100">

        {/* PHONE HEADER */}

        <div className="md:hidden relative h-60 shrink-0 overflow-hidden">
          <img
            src="https://res.cloudinary.com/x4gctqpa/image/upload/f_auto/q_auto/Gemini_Generated_Image_7p7d8s7p7d8s7p7d.jpg"
            alt="Coffee shop"
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />

          <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-[#171717]" />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 h-full flex flex-col items-center justify-center text-center text-white px-6 pb-8"
          >
            <div className="w-14 h-14 rounded-2xl bg-white text-black flex items-center justify-center mb-3">
              <Coffee size={28} />
            </div>

            <h1 className="text-3xl font-black">
              M&T Cafe
            </h1>

            <p className="text-xs tracking-[0.3em] uppercase text-gray-300 mt-2">
              Est. 2023
            </p>
          </motion.div>
        </div>

        {/* LEFT SIDE - IMAGE */}

        <div className="hidden md:flex relative items-center justify-center bg-[#171717] p-12 overflow-hidden">

          <div className="absolute inset-0 opacity-30">
            <img
              src="https://res.cloudinary.com/x4gctqpa/image/upload/f_auto/q_auto/Gemini_Generated_Image_7p7d8s7p7d8s7p7d.jpg"
              alt="Coffee shop"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="absolute inset-0 bg-black/50" />

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="relative z-10 text-center text-white"
          >
            <Coffee size={55} className="mx-auto mb-8" />

            <h1 className="text-5xl font-black mb-4">
              M&T Cafe
            </h1>

            <p className="text-gray-200 text-lg leading-relaxed max-w-sm mx-auto">
              Every cup tells a story. Enjoy your favorite coffee and make every moment special.
            </p>

            <div className="w-16 h-1 bg-white mx-auto mt-8 rounded-full" />

            <p className="mt-6 text-sm tracking-[0.3em] uppercase text-gray-300">
              Est. 2023
            </p>
          </motion.div>
        </div>

        {/* RIGHT SIDE - PASSWORD FORM */}

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
          className="flex flex-col justify-center flex-1 bg-white rounded-t-[2rem] -mt-8 relative z-10 px-6 pt-8 pb-8 md:flex-none md:bg-transparent md:rounded-none md:mt-0 md:static md:py-14 sm:px-16"
        >

          {/* BRAND */}

          <div className="hidden md:flex items-center gap-2 text-black mb-8">
            <Coffee size={25} />

            <span className="font-black text-xl">
              M&T Cafe
            </span>
          </div>

          {/* HEADING */}

          <div className="mb-8">
            <h2 className="text-3xl md:text-4xl font-black text-black mb-3">
              {step === "email"
                ? "Forgot Password?"
                : step === "otp"
                  ? "Verify Your Email"
                  : step === "password"
                    ? "Reset Password"
                    : "Password Updated!"}
            </h2>

            <p className="text-gray-500">
              {step === "email"
                ? "Enter your registered email address and we'll send you a verification code."
                : step === "otp"
                  ? "Enter the 6-digit verification code sent to your email."
                  : step === "password"
                    ? "Create a new password for your M&T Cafe account."
                    : "Your password has been successfully changed. You can now sign in using your new password."}
            </p>
          </div>

          {/* ERROR MESSAGE */}

          {errorMessage && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {errorMessage}
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {successMessage && step !== "success" && (
            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {successMessage}
            </div>
          )}

          {/* STEP 1: EMAIL */}

          {step === "email" && (
            <form onSubmit={handleSendOtp} className="space-y-5">

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    maxLength={150}
                    autoComplete="email"
                    className="w-full pl-12 pr-4 py-4 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition"
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full bg-black text-white py-4 rounded-xl font-bold tracking-wide hover:bg-gray-800 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    SENDING CODE...
                  </>
                ) : (
                  <>
                    SEND VERIFICATION CODE
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>

            </form>
          )}

          {/* STEP 2: VERIFY OTP */}

          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">

              <div className="flex flex-col items-center py-5">
                <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-5">
                  <ShieldCheck size={38} className="text-black" />
                </div>

                <p className="text-sm text-gray-500 text-center">
                  Verification code requested for
                </p>

                <p className="font-bold text-black mt-1 break-all text-center">
                  {email}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  6-Digit Verification Code
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter your 6-digit code"
                  value={otp}
                  onChange={(e) =>
                    setOtp(
                      e.target.value.replace(/\D/g, "").slice(0, 6)
                    )
                  }
                  maxLength={6}
                  required
                  className="w-full px-4 py-5 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition text-center text-2xl font-bold tracking-[0.5em]"
                />

                <p className="text-xs text-gray-400 mt-2 text-center">
                  Your verification code expires after 5 minutes.
                </p>
              </div>

              <motion.button
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                type="submit"
                disabled={loading || resending}
                className="w-full bg-black text-white py-4 rounded-xl font-bold tracking-wide hover:bg-gray-800 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    VERIFYING CODE...
                  </>
                ) : (
                  <>
                    VERIFY CODE
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>

              <div className="text-center text-sm text-gray-500">
                Didn't receive the code?{" "}

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending || loading}
                  className="font-bold text-black hover:text-gray-500 transition disabled:opacity-50"
                >
                  {resending ? "SENDING..." : "Resend Code"}
                </button>
              </div>

              <button
                type="button"
                onClick={backToEmail}
                disabled={loading || resending}
                className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-black transition py-2"
              >
                <ArrowLeft size={17} />
                Use a different email
              </button>

            </form>
          )}

          {/* STEP 3: NEW PASSWORD */}

          {step === "password" && (
            <form onSubmit={handleResetPassword} className="space-y-5">

              {/* NEW PASSWORD */}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  New Password
                </label>

                <div className="relative">
                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    className="w-full pl-12 pr-12 py-4 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                <p className="text-xs text-gray-400 mt-2">
                  Use between 8 and 72 characters.
                </p>
              </div>

              {/* CONFIRM PASSWORD */}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Confirm New Password
                </label>

                <div className="relative">
                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    className="w-full pl-12 pr-12 py-4 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full bg-black text-white py-4 rounded-xl font-bold tracking-wide hover:bg-gray-800 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    RESETTING PASSWORD...
                  </>
                ) : (
                  <>
                    RESET PASSWORD
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>

              <button
                type="button"
                onClick={backToOtp}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-black transition py-2"
              >
                <ArrowLeft size={17} />
                Back to verification
              </button>

            </form>
          )}

          {/* STEP 4: SUCCESS */}

          {step === "success" && (
            <div className="text-center">

              <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 size={42} className="text-green-600" />
              </div>

              <p className="text-gray-600 mb-8">
                {successMessage}
              </p>

              <button
                type="button"
                onClick={() => navigate("/")}
                className="w-full bg-black text-white py-4 rounded-xl font-bold hover:bg-gray-800 transition flex items-center justify-center gap-2"
              >
                BACK TO SIGN IN
                <ArrowRight size={18} />
              </button>

            </div>
          )}

          {/* BACK TO LOGIN */}

          {step === "email" && (
            <Link
              to="/"
              className="mt-8 flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-black transition"
            >
              <ArrowLeft size={17} />
              Back to Sign In
            </Link>
          )}

          {/* FOOTER */}

          <p className="text-center text-xs text-gray-400 mt-10">
            © 2026 M&T Cafe. All rights reserved.
          </p>

        </motion.div>
      </div>
    </section>
  );
}
