import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, Phone, Mail, MapPin, Clock, Loader2 } from "lucide-react";
import ChatWidget from "./ChatWidgets";
import { API_ORIGIN } from "../config";


const API_URL = `${API_ORIGIN}/api`;


export default function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    message: "",
  });

  const [errors, setErrors] = useState({
    name: "",
    email: "",
    message: "",
  });

  const [success, setSuccess] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState("");

  // Fill in the name and email for logged-in customers.
  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("mtCafeUser") || "{}");
      const role = String(user.role || "").toLowerCase();

      if (role && role !== "customer") return;

      setForm((previous) => ({
        ...previous,
        name: previous.name || user.fullName || user.full_name || "",
        email: previous.email || user.email || "",
      }));
    } catch {
      // Ignore broken saved data.
    }
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validate = () => {
    let valid = true;
    const newErrors = { name: "", email: "", message: "" };

    if (!form.name.trim()) {
      newErrors.name = "Name is required";
      valid = false;
    }
    if (!form.email.trim()) {
      newErrors.email = "Email is required";
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = "Please enter a valid email";
      valid = false;
    }
    if (!form.message.trim()) {
      newErrors.message = "Message is required";
      valid = false;
    } else if (form.message.trim().length < 5) {
      newErrors.message = "Message is too short";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    if (!validate() || sending) return;

    setSending(true);

    try {
      const token = localStorage.getItem("mtCafeToken");

      const response = await fetch(`${API_URL}/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to send your message. Please try again."
        );
      }

      setSuccess(true);
      setForm((previous) => ({ ...previous, message: "" }));
      setErrors({ name: "", email: "", message: "" });

      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err) {
      setServerError(
        err instanceof TypeError
          ? "Cannot reach the server. Please try again later."
          : err instanceof Error
            ? err.message
            : "Unable to send your message."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact" className="py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-16">
          
          {/* LEFT SIDE */}
          <div className="flex-1 space-y-12">
            <div className="space-y-4">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-sm font-bold tracking-widest text-gray-400 uppercase"
              >
                Get in Touch
              </motion.h2>

              <motion.h3
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="text-4xl md:text-6xl font-black text-black"
              >
                Visit Our <br />
                <span className="text-gray-400">Sanctuary</span>
              </motion.h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <MapPin className="text-black" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-black">Location</h4>
                    <p className="text-sm text-gray-500 mt-1">
                      Brgy. 8, Tejares Bldg., Bagumbayan, San Jose, Antique
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <Phone className="text-black" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-black">Phone</h4>
                    <a
  href="tel:09082026472"
  className="text-sm text-gray-500 mt-1 hover:text-black transition-colors"
>
  0908 202 6472
</a>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <Mail className="text-black" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-black">Facebook</h4>
                    <a
  href="https://facebook.com/milkandteaantique"
  target="_blank"
  rel="noopener noreferrer"
  className="text-sm text-gray-500 mt-1 hover:text-black transition-colors break-all"
>
  facebook.com/milkandteaantique
</a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <Clock className="text-black" size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-black">Hours</h4>
                    <p className="text-sm text-gray-500 mt-1">
                      Mon-Fri: 7am - 8pm
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="h-[300px] w-full rounded-[3rem] overflow-hidden shadow-2xl border-8 border-gray-50 grayscale hover:grayscale-0 transition-all duration-700"
            >
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3873.091142590963!2d121.9310439!3d10.740434!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33ae383500b19e91%3A0x6f96e70f0cb78d8d!2sTITO%20DON'S!5e0!3m2!1sen!2s!4v1693069680000!5m2!1sen!2s"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
              />
            </motion.div>
          </div>

          {/* RIGHT SIDE */}
          <div className="flex-1 relative">
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="bg-gray-50 p-8 md:p-12 rounded-[4rem] shadow-xl border border-white"
            >
              <h4 className="text-3xl font-black text-black mb-8">
                Send a Message
              </h4>

              <form className="space-y-6" onSubmit={handleSubmit}>
                
                {/* NAME */}
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-4">
                    Full Name
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    type="text"
                    maxLength={100}
                    placeholder="John Doe"
                    className="w-full bg-white rounded-3xl px-6 py-4 shadow-sm"
                  />
                  {errors.name && (
                    <p className="text-red-500 text-xs ml-4">{errors.name}</p>
                  )}
                </div>

                {/* EMAIL */}
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-4">
                    Email Address
                  </label>
                  <input
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    type="email"
                    placeholder="john@example.com"
                    className="w-full bg-white rounded-3xl px-6 py-4 shadow-sm"
                  />
                  {errors.email && (
                    <p className="text-red-500 text-xs ml-4">{errors.email}</p>
                  )}
                </div>

                {/* MESSAGE */}
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-4">
                    Your Message
                  </label>
                  <textarea
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    rows={4}
                    maxLength={1500}
                    placeholder="Tell us something..."
                    className="w-full bg-white rounded-3xl px-6 py-4 shadow-sm resize-none"
                  />
                  {errors.message && (
                    <p className="text-red-500 text-xs ml-4">
                      {errors.message}
                    </p>
                  )}
                </div>

                {serverError && (
                  <p className="text-red-500 text-sm text-center">
                    {serverError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full bg-black text-white py-5 rounded-3xl font-black flex items-center justify-center gap-3 hover:bg-gray-800 transition-all group disabled:opacity-60"
                >
                  {sending ? "Sending..." : "Send Message"}
                  {sending ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <Send size={20} />
                  )}
                </button>
              </form>
            </motion.div>

            {/* SUCCESS MODAL */}
            <AnimatePresence>
              {success && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black z-40"
                  />

                  <motion.div
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-10 py-8 rounded-3xl shadow-2xl flex flex-col items-center gap-4"
                  >
                    {/* Check Icon */}
                    <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center">
                      <svg
                        className="w-8 h-8 text-white"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </div>

                    <h2 className="text-lg font-black text-black">
                      MESSAGE SENT
                    </h2>
                    <p className="text-sm text-gray-500 text-center">
                      THANK YOU FOR REACHING OUT
                    </p>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
       <ChatWidget />
  
    </section>
  );
}