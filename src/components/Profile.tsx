
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  ShieldCheck,
  Save,
  Loader2,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ShoppingBag,
  ArrowRight,
  RotateCcw,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SavedAddressSection } from "./DeliveryDetails";
import { API_ORIGIN } from "../config";

// ==========================================
// TYPES
// ==========================================

interface CustomerProfile {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  authProvider: string;
  profilePicture?: string | null;
  createdAt: string;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  user?: CustomerProfile;
}

// ==========================================
// API CONFIGURATION
// ==========================================


const API_URL = `${API_ORIGIN}/api`;


// ==========================================
// API RESPONSE HANDLER
// ==========================================

async function parseApiResponse(
  response: Response
): Promise<ApiResponse> {
  const responseText = await response.text();

  let data: ApiResponse;

  try {
    data = JSON.parse(responseText) as ApiResponse;
  } catch {
    console.error(
      "Backend returned HTML or invalid JSON:",
      responseText
    );

    throw new Error(
      "The backend returned an invalid response. Please check whether your Express server is running on port 5000 and the profile API route is available."
    );
  }

  if (!response.ok || !data.success) {
    if (response.status === 401) {
      throw new Error(
        data.message || "Your session has expired. Please sign in again."
      );
    }

    throw new Error(
      data.message || "Something went wrong. Please try again."
    );
  }

  return data;
}

// ==========================================
// PROFILE COMPONENT
// ==========================================

// ==========================================
// RESIZE + CROP PHOTO TO A SMALL SQUARE
// ==========================================

function resizeImage(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Unable to read that image."));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("That file is not a valid image."));

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Unable to process that image."));
          return;
        }

        // Center-crop to a square
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;

        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };

      img.src = reader.result as string;
    };

    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  // undefined = no change, "" = remove photo, string = new photo
  const [pendingPhoto, setPendingPhoto] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // The "saved" popup hides itself after a few seconds.
  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => setSuccess(""), 3500);
    return () => window.clearTimeout(timer);
  }, [success]);

  // ==========================================
  // LOAD CUSTOMER PROFILE
  // ==========================================

  useEffect(() => {
    const fetchProfile = async () => {
      const token = sessionStorage.getItem("mtCafeToken");

      if (!token) {
        navigate("/", { replace: true });
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/customer/profile`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );

        const data = await parseApiResponse(response);

        if (!data.user) {
          throw new Error("Customer profile information is missing.");
        }

        let localPhoto: string | null = null;

        try {
          localPhoto =
            JSON.parse(sessionStorage.getItem("mtCafeUser") || "{}")
              .profilePicture ||
            localStorage.getItem(`mtCafeProfilePhoto:${data.user.id}`) ||
            null;
        } catch {
          localPhoto = null;
        }

        setProfile({
          ...data.user,
          profilePicture: data.user.profilePicture || localPhoto,
        });
        setFullName(data.user.fullName || "");
        setPhone(data.user.phone || "");

      } catch (err) {
        console.error("Fetch profile error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your profile."
        );

      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  // ==========================================
  // CHOOSE / REMOVE PROFILE PHOTO
  // ==========================================

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Your photo must be smaller than 5 MB.");
      return;
    }

    try {
      setPendingPhoto(await resizeImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to use that photo.");
    }
  };

  const removePhoto = () => {
    setError("");
    setSuccess("");
    setPendingPhoto("");
  };

  // ==========================================
  // UPDATE CUSTOMER PROFILE
  // ==========================================

  const handleSave = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (fullName.trim().length < 2) {
      setError("Please enter a valid full name.");
      return;
    }

    if (fullName.trim().length > 150) {
      setError("Your full name must not exceed 150 characters.");
      return;
    }

    if (phone.trim().length > 30) {
      setError("Your phone number must not exceed 30 characters.");
      return;
    }

    const token = sessionStorage.getItem("mtCafeToken");

    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/api/customer/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          body: JSON.stringify({
            fullName: fullName.trim(),
            phone: phone.trim(),
            ...(pendingPhoto !== undefined
              ? { profilePicture: pendingPhoto }
              : {}),
          }),
        }
      );

      const data = await parseApiResponse(response);

      if (!data.user) {
        throw new Error("Updated profile information is missing.");
      }

      // Use the photo the customer just chose, even if the server
      // response does not include it.
      const updatedUser: CustomerProfile =
        pendingPhoto !== undefined
          ? { ...data.user, profilePicture: pendingPhoto || null }
          : data.user;

      // Keep the photo in a separate saved place so it is still here
      // after logging out and logging back in.
      if (pendingPhoto !== undefined) {
        try {
          const photoKey = `mtCafeProfilePhoto:${data.user.id}`;

          if (pendingPhoto) {
            localStorage.setItem(photoKey, pendingPhoto);
          } else {
            localStorage.removeItem(photoKey);
          }
        } catch (photoError) {
          console.error("Unable to keep profile photo:", photoError);
        }
      }

      // Update the profile displayed on the page.
      setProfile(updatedUser);
      setPendingPhoto(undefined);

      setFullName(data.user.fullName || "");
      setPhone(data.user.phone || "");

      // ==========================================
      // UPDATE LOCAL STORAGE
      // ==========================================

      const savedUser = sessionStorage.getItem("mtCafeUser");

      if (savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser);

          sessionStorage.setItem("mtCafeUser",
            JSON.stringify({
              ...parsedUser,
              fullName: data.user.fullName,
              phone: data.user.phone,
              profilePicture: updatedUser.profilePicture,
            })
          );

          // Notify other components in the same tab.
          window.dispatchEvent(new Event("storage"));
          window.dispatchEvent(new Event("authChanged"));

        } catch (storageError) {
          console.error(
            "Unable to update saved customer information:",
            storageError
          );
        }
      }

      setSuccess(
        data.message || "Your profile has been updated successfully."
      );

    } catch (err) {
      console.error("Update profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating your profile."
      );

    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (date: string) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <section className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <Loader2 size={30} className="animate-spin" />

          <p className="text-sm">Loading your profile...</p>
        </div>
      </section>
    );
  }

  // ==========================================
  // PROFILE ERROR SCREEN
  // ==========================================

  if (!profile) {
    return (
      <section className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-5">
        <div className="max-w-md rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <UserRound size={30} />
          </div>

          <h2 className="text-xl font-black text-gray-900">
            Unable to load profile
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {error || "Please sign in again to continue."}
          </p>

          <button
            onClick={() => navigate("/")}
            className="mt-6 rounded-xl bg-black px-6 py-3 text-sm font-bold text-white hover:bg-gray-800"
          >
            Back to Login
          </button>
        </div>
      </section>
    );
  }

  // ==========================================
  // VALUES USED BY THE PAGE
  // ==========================================

  const shownPhoto =
    pendingPhoto !== undefined ? pendingPhoto : profile.profilePicture;

  const hasChanges =
    fullName.trim() !== (profile.fullName || "") ||
    phone.trim() !== (profile.phone || "") ||
    pendingPhoto !== undefined;

  const resetChanges = () => {
    setFullName(profile.fullName || "");
    setPhone(profile.phone || "");
    setPendingPhoto(undefined);
    setError("");
  };

  const details = [
    {
      icon: Mail,
      label: "Email",
      value: profile.email,
    },
    {
      icon: ShieldCheck,
      label: "Sign-in method",
      value: `${profile.authProvider || "Email"} account`,
    },
    {
      icon: CalendarDays,
      label: "Member since",
      value: formatDate(profile.createdAt),
    },
  ];

  // ==========================================
  // PROFILE PAGE
  // ==========================================

  return (
    <section className="min-h-screen bg-gray-50 px-4 pb-16 pt-24 md:px-10 md:pt-28">
      <div className="mx-auto max-w-5xl">

        {/* =====================================
            PROFILE HEADER
        ====================================== */}

        <div className="overflow-hidden rounded-[2rem] border border-gray-100 bg-white shadow-sm">

          {/* COVER */}

          <div className="relative h-36 overflow-hidden bg-[#171717] md:h-44">
            <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full border-[28px] border-white/5" />
            <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full border-[24px] border-white/5" />

            <span className="pointer-events-none absolute bottom-2 right-6 select-none text-6xl font-black tracking-tighter text-white/5 md:text-8xl">
              M&T
            </span>

            <button
              onClick={() => navigate("/home")}
              className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20 md:left-6 md:top-6"
            >
              <ArrowLeft size={15} />
              Back to Home
            </button>
          </div>

          {/* AVATAR + NAME */}

          <div className="px-5 pb-7 md:px-9">
            <div className="-mt-14 flex flex-col gap-5 md:-mt-16 md:flex-row md:items-end md:justify-between">

              <div className="flex flex-col gap-4 md:flex-row md:items-end md:gap-6">

                <div className="relative w-fit">
                  {shownPhoto ? (
                    <img
                      src={shownPhoto}
                      alt="Profile"
                      className="h-28 w-28 rounded-full border-4 border-white object-cover shadow-lg md:h-32 md:w-32"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-gray-100 text-gray-400 shadow-lg md:h-32 md:w-32">
                      <UserRound size={46} />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Change profile photo"
                    className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-black text-white shadow-md transition hover:scale-110"
                  >
                    <Camera size={16} />
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </div>

                <div className="min-w-0">
                  <h1 className="break-words text-2xl font-black tracking-tight text-gray-900 md:text-3xl">
                    {profile.fullName}
                  </h1>

                  <p className="mt-1 break-all text-sm text-gray-500">
                    {profile.email}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-black px-3 py-1 text-xs font-bold capitalize text-white">
                      {profile.role || "Customer"}
                    </span>

                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold capitalize text-gray-600">
                      {profile.authProvider || "Email"} sign-in
                    </span>
                  </div>
                </div>
              </div>

              {/* PHOTO ACTIONS */}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50"
                >
                  <Camera size={16} />
                  {shownPhoto ? "Change photo" : "Add photo"}
                </button>

                {shownPhoto && (
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="rounded-xl px-4 py-2.5 text-sm font-bold text-red-500 transition hover:bg-red-50"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {pendingPhoto !== undefined && (
              <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
                You changed your photo. Press "Save Changes" below to keep it.
              </p>
            )}
          </div>
        </div>

        {/* =====================================
            DETAILS + FORM
        ====================================== */}

        <div className="mt-6 grid gap-6 md:grid-cols-3">

          {/* ACCOUNT DETAILS */}

          <div className="space-y-6 md:col-span-1">

            <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-400">
                Account Details
              </h2>

              <div className="mt-5 space-y-5">
                {details.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div key={item.label} className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
                        <Icon size={18} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-400">
                          {item.label}
                        </p>
                        <p className="break-words text-sm font-bold text-gray-900">
                          {item.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => navigate("/menu")}
              className="group flex w-full items-center justify-between rounded-3xl bg-[#171717] p-6 text-left text-white shadow-sm transition hover:bg-black"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                  <ShoppingBag size={20} />
                </div>

                <div>
                  <p className="font-black">Hungry?</p>
                  <p className="text-xs text-gray-400">Browse our menu</p>
                </div>
              </div>

              <ArrowRight
                size={20}
                className="transition group-hover:translate-x-1"
              />
            </button>
          </div>

          {/* PERSONAL INFORMATION FORM */}

          <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm md:col-span-2 md:p-8">

            <div className="mb-7">
              <h2 className="text-xl font-black text-gray-900">
                Personal Information
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Update your name and phone number.
              </p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">

              {/* FULL NAME */}

              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-widest text-gray-400">
                  Full Name
                </label>

                <div className="relative">
                  <UserRound
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={150}
                    placeholder="Enter your full name"
                    className="w-full rounded-2xl border border-gray-200 bg-gray-50 py-4 pl-12 pr-4 text-sm outline-none transition focus:border-black focus:bg-white"
                  />
                </div>
              </div>

              {/* EMAIL ADDRESS */}

              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-widest text-gray-400">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="email"
                    value={profile.email}
                    readOnly
                    className="w-full cursor-not-allowed rounded-2xl border border-gray-100 bg-gray-100 py-4 pl-12 pr-4 text-sm text-gray-500 outline-none"
                  />
                </div>

                <p className="mt-2 text-xs text-gray-400">
                  Your registered email address cannot be changed here.
                </p>
              </div>

              {/* PHONE NUMBER */}

              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-widest text-gray-400">
                  Phone Number
                </label>

                <div className="relative">
                  <Phone
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={30}
                    placeholder="Enter your phone number"
                    className="w-full rounded-2xl border border-gray-200 bg-gray-50 py-4 pl-12 pr-4 text-sm outline-none transition focus:border-black focus:bg-white"
                  />
                </div>
              </div>

              {/* ERROR MESSAGE */}

              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {/* BUTTONS */}

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:items-center sm:justify-between">

                <p className="text-xs text-gray-400">
                  {hasChanges
                    ? "You have unsaved changes."
                    : "Everything is up to date."}
                </p>

                <div className="flex gap-3">
                  {hasChanges && (
                    <button
                      type="button"
                      onClick={resetChanges}
                      disabled={saving}
                      className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 py-3.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
                    >
                      <RotateCcw size={15} />
                      Discard
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={saving || !hasChanges}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-black px-7 py-3.5 text-sm font-bold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
                  >
                    {saving ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save size={17} />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </div>

            </form>
          </div>

          {/* SAVED DELIVERY ADDRESS + PHONE */}

          <SavedAddressSection />
        </div>
      </div>

      {/* SAVED POPUP */}

      <AnimatePresence>
        {success && (
          <motion.div
            key="saved"
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed left-1/2 top-24 z-[100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600">
              <CheckCircle2 size={22} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-gray-900">Profile saved</p>
              <p className="text-xs text-gray-500">{success}</p>
            </div>

            <button
              onClick={() => setSuccess("")}
              aria-label="Close"
              className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-black"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
