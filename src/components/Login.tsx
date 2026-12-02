
import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Link, useNavigate } from "react-router-dom";
import { API_ORIGIN } from "../config";

import {
  Eye,
  EyeOff,
  Coffee,
  Mail,
  Lock,
  ArrowRight,
  Chrome,
  Loader2,
  UserRound,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";

import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { saveSession, type Role } from "../auth/auth";

interface LoginProps {
  onLogin: () => void;
  onContinueAsGuest: () => void;
}

type AuthMode = "login" | "register";

const API_URL = API_ORIGIN;

interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  pendingToken?: string;
  requiresOtp?: boolean;
  requiresOTP?: boolean;
  user?: {
    id: number;
    fullName: string;
    email: string;
    role: string;
    accountStatus: string;
    authProvider: string;
    profilePicture?: string | null;
  };
  retryAfter?: number;
}

export default function Login({
  onLogin,
  onContinueAsGuest,
}: LoginProps) {
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otp, setOtp] = useState("");
  const [pendingToken, setPendingToken] = useState("");
  const [showOtpForm, setShowOtpForm] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // ==========================================
  // API RESPONSE HELPER
  // ==========================================

  const readResponse = async (
    response: Response
  ): Promise<AuthResponse> => {
    const text = await response.text();

    let data: AuthResponse;

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        "The server returned an invalid response. Check that your backend is running on port 5000."
      );
    }

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Something went wrong. Please try again."
      );
    }

    return data;
  };

  // ==========================================
  // SAVE USER SESSION
  // ==========================================

  const saveCustomerSession = (data: AuthResponse) => {
    if (!data.token || !data.user) {
      throw new Error(
        "Invalid login response. Please try again."
      );
    }

    // Get the actual role returned by MySQL through the backend
    const userRole = data.user.role?.toLowerCase().trim();

    // Only allow recognized account roles
    if (
      !userRole ||
      !["admin", "customer", "cashier"].includes(userRole)
    ) {
      throw new Error(
        "Invalid account role. Please contact the administrator."
      );
    }

    // Check account status
    const accountStatus = data.user.accountStatus?.toLowerCase();

    if (accountStatus && accountStatus !== "active") {
      throw new Error(
        "Your account is not active. Please contact the administrator."
      );
    }

    // Save the login for THIS browser tab only (sessionStorage), so another
    // window can be logged in as a different account at the same time.
    saveSession(
      data.token,
      {
        ...data.user,
        role: userRole,
      },
      userRole as Role
    );

    // Clear OTP information
    setPendingToken("");
    setOtp("");
    setShowOtpForm(false);

    // Notify Navbar and other components
    window.dispatchEvent(new Event("authChanged"));

    // Notify parent component
    onLogin();

    // Redirect according to account role
    if (userRole === "admin") {
      navigate("/admin");
    } else if (userRole === "cashier") {
      navigate("/cashier/orders");
    } else {
      navigate("/home");
    }
  };

  // ==========================================
  // START OTP VERIFICATION
  // ==========================================

  const startOtpVerification = (data: AuthResponse) => {
    const requiresOtp =
      data.requiresOtp === true ||
      data.requiresOTP === true;

    if (!requiresOtp || !data.pendingToken) {
      throw new Error(
        "The server did not request OTP verification. Please check your backend configuration."
      );
    }

    setPendingToken(data.pendingToken);
    setOtp("");
    setShowOtpForm(true);

    setSuccessMessage(
      data.message ||
        "A 6-digit verification code has been sent to your email."
    );
  };

  // ==========================================
  // EMAIL LOGIN / REGISTRATION
  // ==========================================

  const handleEmailAuthentication = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (mode === "register") {
      if (fullName.trim().length < 2) {
        setErrorMessage("Please enter your full name.");
        return;
      }

      if (password.length < 8) {
        setErrorMessage(
          "Your password must contain at least 8 characters."
        );
        return;
      }

      if (password.length > 72) {
        setErrorMessage(
          "Your password must not exceed 72 characters."
        );
        return;
      }

      if (password !== confirmPassword) {
        setErrorMessage("Your passwords do not match.");
        return;
      }
    }

    try {
      setLoading(true);

      const endpoint =
        mode === "register"
          ? "/api/auth/register"
          : "/api/auth/login";

      const payload =
        mode === "register"
          ? {
              fullName: fullName.trim(),
              email: email.trim().toLowerCase(),
              password,
            }
          : {
              email: email.trim().toLowerCase(),
              password,
            };

      const response = await fetch(
        `${API_URL}${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await readResponse(response);

      // Login goes straight in (no OTP).
      // Only new account registration needs OTP verification.
      if (mode === "login" && data.token && data.user) {
        saveCustomerSession(data);
      } else {
        startOtpVerification(data);
      }

    } catch (error) {
      console.error(
        "Email authentication error:",
        error
      );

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
  // VERIFY EMAIL OTP
  // ==========================================

  const handleVerifyOtp = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    const cleanOtp = otp.trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage(
        "Please enter a valid 6-digit verification code."
      );
      return;
    }

    if (!pendingToken) {
      setErrorMessage(
        "Your verification session has expired. Please sign in again."
      );
      return;
    }

    try {
      setLoadingOtp(true);

      const response = await fetch(
        `${API_URL}/api/auth/verify-login-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pendingToken,
            otp: cleanOtp,
          }),
        }
      );

      const data = await readResponse(response);

      // Save the actual account role after OTP verification
      saveCustomerSession(data);

    } catch (error) {
      console.error(
        "OTP verification error:",
        error
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to verify your code."
      );
    } finally {
      setLoadingOtp(false);
    }
  };

  // ==========================================
  // RESEND OTP
  // ==========================================

  const handleResendOtp = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    if (!pendingToken) {
      setErrorMessage(
        "Your verification session has expired. Please sign in again."
      );
      return;
    }

    try {
      setResendingOtp(true);

      const response = await fetch(
        `${API_URL}/api/auth/resend-login-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pendingToken,
          }),
        }
      );

      const data = await readResponse(response);

      setOtp("");

      setSuccessMessage(
        data.message ||
          "A new verification code has been sent to your email."
      );

    } catch (error) {
      console.error("Resend OTP error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to resend verification code."
      );
    } finally {
      setResendingOtp(false);
    }
  };

  // ==========================================
  // BACK TO LOGIN
  // ==========================================

  const backToLogin = () => {
    setShowOtpForm(false);
    setPendingToken("");
    setOtp("");
    setPassword("");

    setErrorMessage("");
    setSuccessMessage("");
  };

  // ==========================================
  // GOOGLE SIGN-IN
  // ==========================================

  const handleGoogleLogin = async () => {
    try {
      setErrorMessage("");
      setSuccessMessage("");
      setLoadingGoogle(true);

      const result = await signInWithPopup(
        auth,
        googleProvider
      );

      const idToken = await result.user.getIdToken();

      const response = await fetch(
        `${API_URL}/api/auth/google`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ idToken }),
        }
      );

      const data = await readResponse(response);

      // Save the role returned by the backend
      console.log("Google authentication response:", data);

      saveCustomerSession(data);

    } catch (error: any) {
      console.error("Google login error:", error);

      if (error.code === "auth/popup-closed-by-user") {
        setErrorMessage(
          "Google sign-in was cancelled."
        );
      } else if (error.code === "auth/popup-blocked") {
        setErrorMessage(
          "Your browser blocked the Google sign-in popup. Please allow popups and try again."
        );
      } else {
        setErrorMessage(
          error.message ||
            "Unable to sign in with Google."
        );
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  // ==========================================
  // SWITCH LOGIN / REGISTER
  // ==========================================

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);

    setFullName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");

    setOtp("");
    setPendingToken("");
    setShowOtpForm(false);

    setErrorMessage("");
    setSuccessMessage("");

    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // ==========================================
  // GUEST LOGIN
  // ==========================================

  const handleGuest = () => {
    onContinueAsGuest();
    navigate("/home");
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

            <h1 className="text-3xl font-black">M&T Cafe</h1>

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

        {/* RIGHT SIDE - AUTHENTICATION FORM */}

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
          className="flex flex-col justify-center flex-1 bg-white rounded-t-[2rem] -mt-8 relative z-10 px-6 pt-8 pb-8 md:flex-none md:bg-transparent md:rounded-none md:mt-0 md:static md:py-14 sm:px-16"
        >

          {/* BRAND AND HEADING */}

          <div className="mb-8">

            <div className="hidden md:flex items-center gap-2 text-black mb-8">
              <Coffee size={25} />

              <span className="font-black text-xl">
                M&T Cafe
              </span>
            </div>

            <h2 className="text-3xl md:text-4xl font-black text-black mb-3">
              {showOtpForm
                ? "Verify Your Email"
                : mode === "login"
                  ? "Welcome Back!"
                  : "Create Account"}
            </h2>

            <p className="text-gray-500">
              {showOtpForm
                ? "Enter the 6-digit verification code sent to your email."
                : mode === "login"
                  ? "Sign in to continue to M&T Cafe."
                  : "Join M&T Cafe and enjoy your favorite drinks."}
            </p>
          </div>

          {/* ERROR MESSAGE */}

          {errorMessage && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {errorMessage}
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {successMessage && (
            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {successMessage}
            </div>
          )}

          {/* OTP VERIFICATION FORM */}

          {showOtpForm ? (

            <form
              onSubmit={handleVerifyOtp}
              className="space-y-5"
            >

              <div className="flex flex-col items-center py-5">

                <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-5">
                  <ShieldCheck
                    size={38}
                    className="text-black"
                  />
                </div>

                <p className="text-sm text-gray-500 text-center">
                  Verification code sent to
                </p>

                <p className="font-bold text-black mt-1 break-all">
                  {email}
                </p>
              </div>

              {/* OTP INPUT */}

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
                      e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6)
                    )
                  }
                  maxLength={6}
                  required
                  autoFocus
                  className="w-full px-4 py-5 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition text-center text-2xl font-bold tracking-[0.5em]"
                />

                <p className="text-xs text-gray-400 mt-2 text-center">
                  Your verification code expires after 5 minutes.
                </p>
              </div>

              {/* VERIFY BUTTON */}

              <motion.button
                whileHover={{
                  scale: loadingOtp ? 1 : 1.02,
                }}
                whileTap={{
                  scale: loadingOtp ? 1 : 0.98,
                }}
                type="submit"
                disabled={loadingOtp || resendingOtp}
                className="w-full bg-black text-white py-4 rounded-xl font-bold tracking-wide hover:bg-gray-800 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loadingOtp ? (
                  <>
                    <Loader2
                      size={19}
                      className="animate-spin"
                    />
                    VERIFYING CODE...
                  </>
                ) : (
                  <>
                    VERIFY & SIGN IN
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>

              {/* RESEND OTP */}

              <div className="text-center text-sm text-gray-500">
                Didn't receive the code?{" "}

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendingOtp || loadingOtp}
                  className="font-bold text-black hover:text-gray-500 transition disabled:opacity-50"
                >
                  {resendingOtp
                    ? "SENDING..."
                    : "Resend Code"}
                </button>
              </div>

              {/* BACK BUTTON */}

              <button
                type="button"
                onClick={backToLogin}
                disabled={loadingOtp || resendingOtp}
                className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-black transition py-2"
              >
                <ArrowLeft size={17} />
                Back to Sign In
              </button>

            </form>

          ) : (

            /* EMAIL LOGIN / REGISTRATION FORM */

            <form
              onSubmit={handleEmailAuthentication}
              className="space-y-5"
            >

              {/* FULL NAME */}

              {mode === "register" && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name
                  </label>

                  <div className="relative">
                    <UserRound
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) =>
                        setFullName(e.target.value)
                      }
                      required
                      maxLength={150}
                      autoComplete="name"
                      className="w-full pl-12 pr-4 py-4 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition"
                    />
                  </div>
                </div>
              )}

              {/* EMAIL */}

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
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    required
                    maxLength={150}
                    autoComplete="email"
                    className="w-full pl-12 pr-4 py-4 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition"
                  />
                </div>
              </div>

              {/* PASSWORD */}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder={
                      mode === "register"
                        ? "Create a password"
                        : "Enter your password"
                    }
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    required
                    minLength={
                      mode === "register" ? 8 : undefined
                    }
                    autoComplete={
                      mode === "register"
                        ? "new-password"
                        : "current-password"
                    }
                    className="w-full pl-12 pr-12 py-4 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* CONFIRM PASSWORD */}

              {mode === "register" && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Confirm Password
                  </label>

                  <div className="relative">
                    <Lock
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      required
                      autoComplete="new-password"
                      className="w-full pl-12 pr-12 py-4 rounded-xl border border-gray-200 bg-gray-50 outline-none focus:border-black focus:bg-white transition"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(
                          !showConfirmPassword
                        )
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
              )}

              {/* REMEMBER AND FORGOT PASSWORD */}

              {mode === "login" && (
                <div className="flex items-center justify-between text-sm">

                  <label className="flex items-center gap-2 text-gray-500 cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-black w-4 h-4"
                    />
                    Remember me
                  </label>

                  <Link
                    to="/forgot-password"
                    className="font-semibold text-black hover:text-gray-500 transition"
                  >
                    Forgot Password?
                  </Link>
                </div>
              )}

              {/* SUBMIT BUTTON */}

              <motion.button
                whileHover={{
                  scale: loading ? 1 : 1.02,
                }}
                whileTap={{
                  scale: loading ? 1 : 0.98,
                }}
                type="submit"
                disabled={loading || loadingGoogle}
                className="w-full bg-black text-white py-4 rounded-xl font-bold tracking-wide hover:bg-gray-800 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2
                      size={19}
                      className="animate-spin"
                    />

                    {mode === "register"
                      ? "CREATING ACCOUNT..."
                      : "SIGNING IN..."}
                  </>
                ) : (
                  <>
                    {mode === "register"
                      ? "CREATE ACCOUNT"
                      : "SIGN IN"}

                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>

            </form>
          )}

          {/* SWITCH LOGIN / REGISTER */}

          {!showOtpForm && (
            <>
              <div className="mt-8 text-center text-sm text-gray-500">
                {mode === "login" ? (
                  <>
                    Don't have an account?{" "}

                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className="font-bold text-black hover:text-gray-500 transition"
                    >
                      Create Account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}

                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="font-bold text-black hover:text-gray-500 transition"
                    >
                      Sign In
                    </button>
                  </>
                )}
              </div>

              {/* DIVIDER */}

              <div className="flex items-center gap-4 my-7">
                <div className="flex-1 h-px bg-gray-200" />

                <span className="text-xs text-gray-400 uppercase tracking-widest">
                  Or
                </span>

                <div className="flex-1 h-px bg-gray-200" />
              </div>

              {/* GOOGLE SIGN-IN */}

              <motion.button
                whileHover={{
                  scale: loadingGoogle ? 1 : 1.02,
                }}
                whileTap={{
                  scale: loadingGoogle ? 1 : 0.98,
                }}
                type="button"
                onClick={handleGoogleLogin}
                disabled={loadingGoogle || loading}
                className="w-full flex items-center justify-center gap-3 border border-gray-300 text-black py-4 rounded-xl font-bold hover:bg-gray-50 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loadingGoogle ? (
                  <>
                    <Loader2
                      size={20}
                      className="animate-spin"
                    />
                    CONNECTING TO GOOGLE...
                  </>
                ) : (
                  <>
                    <Chrome size={20} />
                    CONTINUE WITH GOOGLE
                  </>
                )}
              </motion.button>

              {/* GUEST LOGIN */}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleGuest}
                className="w-full mt-4 flex items-center justify-center gap-3 bg-black text-white py-4 rounded-xl font-bold hover:bg-gray-800 transition"
              >
                CONTINUE AS GUEST
                <ArrowRight size={18} />
              </motion.button>

              <p className="text-center text-xs text-gray-400 mt-4">
                Browse our cafe without creating an account.
              </p>
            </>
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
