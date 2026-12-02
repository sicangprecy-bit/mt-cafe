import { useEffect, useState } from "react";
import { Clock, Save, Loader2 } from "lucide-react";
import { API_ORIGIN } from "../config";

type WaitSettings = {
  baseMinutes: number;
  perItemMinutes: number;
  maxMinutes: number;
  busyMode: boolean;
  busyExtraMinutes: number;
};

type FormState = {
  baseMinutes: string;
  perItemMinutes: string;
  maxMinutes: string;
  busyExtraMinutes: string;
  busyMode: boolean;
};

const DEFAULTS: WaitSettings = {
  baseMinutes: 5,
  perItemMinutes: 2,
  maxMinutes: 60,
  busyMode: false,
  busyExtraMinutes: 10,
};

const toForm = (s: WaitSettings): FormState => ({
  baseMinutes: String(s.baseMinutes),
  perItemMinutes: String(s.perItemMinutes),
  maxMinutes: String(s.maxMinutes),
  busyExtraMinutes: String(s.busyExtraMinutes),
  busyMode: s.busyMode,
});

const authHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem("mtCafeToken") || ""}`,
  "Content-Type": "application/json",
});

function NumberField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
      </label>

      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
      />

      <p className="text-xs text-gray-400 mt-1">{hint}</p>
    </div>
  );
}

// Admin section: tune the estimated wait time. Saves to the server
// (not the browser), so customers see the new numbers right away.
export default function WaitTimeSettings() {
  const [form, setForm] = useState<FormState>(toForm(DEFAULTS));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch(`${API_ORIGIN}/api/staff/wait-settings`, {
          headers: authHeaders(),
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load wait time settings.");
        }

        if (!cancelled) setForm(toForm(data.settings));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load wait time settings."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!saved) return;
    const timeout = window.setTimeout(() => setSaved(false), 3000);
    return () => window.clearTimeout(timeout);
  }, [saved]);

  const update = (field: keyof FormState, value: string | boolean) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setSaved(false);
    setError("");
  };

  // Live example so the owner can see what the numbers mean.
  const base = Number(form.baseMinutes) || 0;
  const per = Number(form.perItemMinutes) || 0;
  const max = Number(form.maxMinutes) || 0;
  const extra = form.busyMode ? Number(form.busyExtraMinutes) || 0 : 0;
  const example = (drinks: number) =>
    Math.min(max, base + drinks * per + extra);

  const handleSave = async () => {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`${API_ORIGIN}/api/staff/wait-settings`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          baseMinutes: Number(form.baseMinutes),
          perItemMinutes: Number(form.perItemMinutes),
          maxMinutes: Number(form.maxMinutes),
          busyExtraMinutes: Number(form.busyExtraMinutes),
          busyMode: form.busyMode,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save wait time settings.");
      }

      setForm(toForm(data.settings));
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Cannot reach the server. Please try again."
          : err instanceof Error
            ? err.message
            : "Unable to save wait time settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center">
          <Clock size={22} />
        </div>

        <div>
          <h2 className="font-black text-gray-900">Estimated Wait Time</h2>

          <p className="text-xs text-gray-500 mt-1">
            Controls the wait shown to customers at checkout and on the order
            tracker.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="animate-spin" size={24} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <NumberField
              label="Base Minutes"
              hint="Minimum wait, even when the queue is empty."
              value={form.baseMinutes}
              onChange={(v) => update("baseMinutes", v)}
            />

            <NumberField
              label="Minutes per Drink"
              hint="Added for every item already in the queue."
              value={form.perItemMinutes}
              onChange={(v) => update("perItemMinutes", v)}
            />

            <NumberField
              label="Maximum Wait"
              hint="The estimate never goes above this."
              value={form.maxMinutes}
              onChange={(v) => update("maxMinutes", v)}
            />

            <NumberField
              label="Busy Mode Extra Minutes"
              hint="Added to every estimate while Busy Mode is on."
              value={form.busyExtraMinutes}
              onChange={(v) => update("busyExtraMinutes", v)}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-4 mt-4 border-t border-gray-100">
            <div>
              <p className="font-semibold text-gray-900 text-sm">Busy Mode</p>

              <p className="text-xs text-gray-500 mt-1">
                Turn on during a rush to add extra minutes to every estimate.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={form.busyMode}
              onClick={() => update("busyMode", !form.busyMode)}
              className={`relative w-12 h-6 rounded-full transition flex-shrink-0 ${
                form.busyMode ? "bg-black" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition ${
                  form.busyMode ? "left-7" : "left-1"
                }`}
              />
            </button>
          </div>

          <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 text-sm text-gray-600">
            <p className="font-semibold text-gray-900 mb-1">Example</p>
            Empty queue: <strong>~{example(0)} min</strong> · 5 drinks ahead:{" "}
            <strong>~{example(5)} min</strong> · 15 drinks ahead:{" "}
            <strong>~{example(15)} min</strong>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm">
              {error}
            </div>
          )}

          {saved && (
            <div className="mt-4 p-3 rounded-xl bg-green-50 text-green-700 text-sm font-semibold">
              Wait time settings saved.
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-black text-white font-bold text-sm hover:bg-gray-800 transition disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              Save Wait Time
            </button>
          </div>
        </>
      )}
    </section>
  );
}
