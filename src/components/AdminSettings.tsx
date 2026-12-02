
import { useEffect, useState } from "react";
import { useDialog } from "./ConfirmDialog";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Store,
  User,
  Bell,
  ShoppingBag,
  Save,
  RotateCcw,
  CheckCircle,
} from "lucide-react";
import AdminShell from "./AdminShell";
import WaitTimeSettings from "./WaitTimeSettings";

type CafeSettings = {
  cafeName: string;
  contactNumber: string;
  email: string;
  address: string;
  acceptOrders: boolean;
  enableOrderNotifications: boolean;
  enablePaymentNotifications: boolean;
  enableCustomerNotifications: boolean;
};

const defaultSettings: CafeSettings = {
  cafeName: "M&T Cafe",
  contactNumber: "",
  email: "",
  address: "",
  acceptOrders: true,
  enableOrderNotifications: true,
  enablePaymentNotifications: true,
  enableCustomerNotifications: true,
};

export default function AdminSettings() {
  const { confirm, dialog } = useDialog();
  const navigate = useNavigate();

  const [settings, setSettings] =
    useState<CafeSettings>(() => {
      try {
        const saved = localStorage.getItem("mtCafeSettings");

        return saved
          ? { ...defaultSettings, ...JSON.parse(saved) }
          : defaultSettings;
      } catch {
        return defaultSettings;
      }
    });

  const [savedMessage, setSavedMessage] = useState(false);

  const adminUser = (() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("mtCafeUser") || "{}"
      );
    } catch {
      return {};
    }
  })();

  const adminName =
    adminUser.fullName ||
    adminUser.full_name ||
    "Administrator";

  const adminEmail = adminUser.email || "Not available";

  useEffect(() => {
    if (!savedMessage) return;

    const timeout = window.setTimeout(() => {
      setSavedMessage(false);
    }, 3000);

    return () => window.clearTimeout(timeout);
  }, [savedMessage]);

  const handleChange = (
    field: keyof CafeSettings,
    value: string | boolean
  ) => {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSavedMessage(false);
  };

  const handleSave = () => {
    localStorage.setItem(
      "mtCafeSettings",
      JSON.stringify(settings)
    );

    setSavedMessage(true);
  };

  const handleReset = async () => {
    const confirmed = await confirm({
      title: "Reset all settings?",
      message: "Every setting will go back to its default value.",
      confirmLabel: "Yes, reset",
      tone: "warning",
    });

    if (!confirmed) return;

    setSettings(defaultSettings);
    localStorage.removeItem("mtCafeSettings");
    setSavedMessage(false);
  };

  const Toggle = ({
    label,
    description,
    checked,
    onChange,
  }: {
    label: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }) => (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-gray-100 last:border-0">
      <div>
        <p className="font-semibold text-gray-900 text-sm">
          {label}
        </p>

        <p className="text-xs text-gray-500 mt-1">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-6 rounded-full transition flex-shrink-0 ${
          checked ? "bg-black" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition ${
            checked ? "left-7" : "left-1"
          }`}
        />
      </button>
    </div>
  );

  return (
    <AdminShell>

      {/* HEADER */}

      <header className="admin-hero">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">

          <div>
            <button
              onClick={() => navigate("/admin")}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-black transition mb-3 admin-back"
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </button>

            <p className="text-sm text-gray-400">
              M&T Cafe / Administration
            </p>

            <h1 className="text-2xl md:text-3xl font-black text-gray-900">
              Admin Settings
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Manage your cafe information and system preferences.
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-bold text-gray-900">
                {adminName}
              </p>

              <p className="text-xs text-gray-500">
                Administrator
              </p>
            </div>

            <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center font-bold">
              {adminName.charAt(0).toUpperCase()}
            </div>
          </div>

        </div>
      </header>

      {/* MAIN CONTENT */}

      <main className="max-w-6xl mx-auto p-5 md:p-9">

        {/* SAVE MESSAGE */}

        {savedMessage && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 flex items-center gap-3">
            <CheckCircle size={20} />

            <p className="text-sm font-semibold">
              Settings saved successfully!
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT COLUMN */}

          <div className="lg:col-span-2 space-y-6">

            {/* CAFE INFORMATION */}

            <section className="bg-white border border-gray-200 rounded-2xl p-6">

              <div className="flex items-center gap-3 mb-6">
                <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center">
                  <Store size={22} />
                </div>

                <div>
                  <h2 className="font-black text-gray-900">
                    Cafe Information
                  </h2>

                  <p className="text-xs text-gray-500 mt-1">
                    Manage your cafe's basic information.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Cafe Name
                  </label>

                  <input
                    type="text"
                    value={settings.cafeName}
                    onChange={(e) =>
                      handleChange("cafeName", e.target.value)
                    }
                    placeholder="Enter cafe name"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Contact Number
                  </label>

                  <input
                    type="tel"
                    value={settings.contactNumber}
                    onChange={(e) =>
                      handleChange("contactNumber", e.target.value)
                    }
                    placeholder="Enter contact number"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email Address
                  </label>

                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) =>
                      handleChange("email", e.target.value)
                    }
                    placeholder="Enter cafe email"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Cafe Address
                  </label>

                  <input
                    type="text"
                    value={settings.address}
                    onChange={(e) =>
                      handleChange("address", e.target.value)
                    }
                    placeholder="Enter cafe address"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </div>

              </div>
            </section>

            {/* ORDER PREFERENCES */}

            <section className="bg-white border border-gray-200 rounded-2xl p-6">

              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center">
                  <ShoppingBag size={22} />
                </div>

                <div>
                  <h2 className="font-black text-gray-900">
                    Order Preferences
                  </h2>

                  <p className="text-xs text-gray-500 mt-1">
                    Configure your order preferences.
                  </p>
                </div>
              </div>

              <Toggle
                label="Accept New Orders"
                description="Preference for accepting new customer orders."
                checked={settings.acceptOrders}
                onChange={(value) =>
                  handleChange("acceptOrders", value)
                }
              />

            </section>

            {/* ESTIMATED WAIT TIME (saved on the server) */}

            <WaitTimeSettings />

            {/* NOTIFICATION SETTINGS */}

            <section className="bg-white border border-gray-200 rounded-2xl p-6">

              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center">
                  <Bell size={22} />
                </div>

                <div>
                  <h2 className="font-black text-gray-900">
                    Notification Preferences
                  </h2>

                  <p className="text-xs text-gray-500 mt-1">
                    Choose which notifications you prefer to receive.
                  </p>
                </div>
              </div>

              <Toggle
                label="Order Notifications"
                description="Receive notifications about new customer orders."
                checked={settings.enableOrderNotifications}
                onChange={(value) =>
                  handleChange("enableOrderNotifications", value)
                }
              />

              <Toggle
                label="Payment Notifications"
                description="Receive notifications about customer payments."
                checked={settings.enablePaymentNotifications}
                onChange={(value) =>
                  handleChange("enablePaymentNotifications", value)
                }
              />

              <Toggle
                label="Customer Notifications"
                description="Receive notifications related to customer activity."
                checked={settings.enableCustomerNotifications}
                onChange={(value) =>
                  handleChange("enableCustomerNotifications", value)
                }
              />

            </section>

          </div>

          {/* RIGHT COLUMN */}

          <div className="space-y-6">

            {/* ADMIN ACCOUNT */}

            <section className="bg-white border border-gray-200 rounded-2xl p-6">

              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center">
                  <User size={22} />
                </div>

                <div>
                  <h2 className="font-black text-gray-900">
                    Administrator Account
                  </h2>

                  <p className="text-xs text-gray-500 mt-1">
                    Current account information.
                  </p>
                </div>
              </div>

              <div className="space-y-4">

                <div>
                  <p className="text-xs text-gray-500 mb-1">
                    Full Name
                  </p>

                  <p className="font-semibold text-sm text-gray-900">
                    {adminName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">
                    Email Address
                  </p>

                  <p className="font-semibold text-sm text-gray-900 break-all">
                    {adminEmail}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">
                    Account Role
                  </p>

                  <span className="inline-block bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-xs font-bold">
                    Administrator
                  </span>
                </div>

              </div>

              <p className="text-xs text-gray-400 mt-5 leading-relaxed">
                Account information is displayed from your current login. Editing account details is not available in this version.
              </p>

            </section>

            {/* SYSTEM INFORMATION */}

            <section className="bg-white border border-gray-200 rounded-2xl p-6">

              <h2 className="font-black text-gray-900 mb-4">
                System Information
              </h2>

              <div className="space-y-3 text-sm">

                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">
                    Application
                  </span>

                  <span className="font-semibold text-gray-900">
                    M&T Cafe
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">
                    User Role
                  </span>

                  <span className="font-semibold text-gray-900">
                    Administrator
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">
                    Version
                  </span>

                  <span className="font-semibold text-gray-900">
                    1.0.0
                  </span>
                </div>

              </div>

            </section>

          </div>

        </div>

        {/* ACTION BUTTONS */}

        <div className="mt-8 flex flex-col sm:flex-row justify-end gap-3">

          <button
            onClick={handleReset}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-100 transition"
          >
            <RotateCcw size={17} />
            Reset Settings
          </button>

          <button
            onClick={handleSave}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-black text-white font-bold text-sm hover:bg-gray-800 transition"
          >
            <Save size={17} />
            Save Settings
          </button>

        </div>

        <p className="text-center text-xs text-gray-400 mt-10">
          © 2026 M&T Cafe. Administration Panel.
        </p>

      </main>
      {dialog}
    </AdminShell>
  );
}
