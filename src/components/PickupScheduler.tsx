import { useEffect, useRef, useState } from "react";
import { CalendarClock, Zap } from "lucide-react";
import { API_ORIGIN } from "../config";

type Slot = { time: string; label: string; remaining: number };
type Day = { date: string; label: string; slots: Slot[] };

type Props = {
  // null = as soon as possible, otherwise the slot's `time` value.
  value: string | null;
  onChange: (value: string | null) => void;
};

// Lets a pickup customer choose "As soon as possible" or a time slot.
export default function PickupScheduler({ value, onChange }: Props) {
  const [days, setDays] = useState<Day[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"asap" | "later">(value ? "later" : "asap");
  const [dayIndex, setDayIndex] = useState(0);

  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch(`${API_ORIGIN}/api/pickup-slots`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load pickup times.");
        }

        if (cancelled) return;

        const loaded: Day[] = data.days || [];
        setDays(loaded);
        setError("");

        // If the chosen slot filled up or passed, drop back to ASAP.
        const chosen = valueRef.current;

        if (chosen) {
          const stillOpen = loaded.some((day) =>
            day.slots.some(
              (slot) => slot.time === chosen && slot.remaining > 0
            )
          );

          if (!stillOpen) {
            onChange(null);
            setMode("asap");
            setError("Your chosen pickup time is no longer available.");
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof TypeError
              ? "Cannot reach the server."
              : err instanceof Error
                ? err.message
                : "Unable to load pickup times."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    const timer = window.setInterval(load, 60000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasSlots = days.some((day) => day.slots.length > 0);
  const day = days[dayIndex];

  const chooseAsap = () => {
    setMode("asap");
    onChange(null);
  };

  const chooseLater = () => {
    if (!hasSlots) return;

    setMode("later");

    // Jump to the first day that has slots.
    const firstWithSlots = days.findIndex((d) => d.slots.length > 0);
    if (firstWithSlots >= 0) setDayIndex(firstWithSlots);
  };

  const selectedLabel = (() => {
    if (!value) return "";

    for (const d of days) {
      const slot = d.slots.find((s) => s.time === value);
      if (slot) return `${d.label}, ${slot.label}`;
    }

    return "";
  })();

  return (
    <div className="mb-6">
      <p className="text-sm font-bold mb-3">Pickup Time</p>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={chooseAsap}
          className={`border-2 rounded-xl p-4 text-left transition ${
            mode === "asap"
              ? "border-black bg-gray-50"
              : "border-gray-200 hover:border-gray-400"
          }`}
        >
          <Zap size={22} className="mb-2" />
          <p className="font-black text-sm">As soon as possible</p>
          <p className="text-xs text-gray-400 mt-1">Ready after the wait</p>
        </button>

        <button
          type="button"
          onClick={chooseLater}
          disabled={!hasSlots}
          className={`border-2 rounded-xl p-4 text-left transition disabled:opacity-50 disabled:cursor-not-allowed ${
            mode === "later"
              ? "border-black bg-gray-50"
              : "border-gray-200 hover:border-gray-400"
          }`}
        >
          <CalendarClock size={22} className="mb-2" />
          <p className="font-black text-sm">Schedule for later</p>
          <p className="text-xs text-gray-400 mt-1">
            {loading
              ? "Loading times..."
              : hasSlots
                ? "Pick a time slot"
                : "No times available"}
          </p>
        </button>
      </div>

      {mode === "later" && day && (
        <div className="mt-4">
          <div className="flex gap-2 mb-3">
            {days.map((d, index) => (
              <button
                key={d.date}
                type="button"
                onClick={() => setDayIndex(index)}
                disabled={d.slots.length === 0}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                  index === dayIndex
                    ? "bg-black text-white border-black"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto pr-1">
            {day.slots.map((slot) => {
              const full = slot.remaining <= 0;
              const selected = value === slot.time;

              return (
                <button
                  key={slot.time}
                  type="button"
                  disabled={full}
                  onClick={() => onChange(slot.time)}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                    selected
                      ? "bg-black text-white border-black"
                      : full
                        ? "bg-gray-50 text-gray-300 border-gray-100 line-through cursor-not-allowed"
                        : "bg-white text-gray-800 border-gray-200 hover:border-black"
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>

          {selectedLabel ? (
            <p className="text-xs text-green-700 mt-3">
              Pickup at <strong>{selectedLabel}</strong>
            </p>
          ) : (
            <p className="text-xs text-gray-400 mt-3">
              Choose a time to continue, or switch to "As soon as possible".
            </p>
          )}
        </div>
      )}

      {error && <p className="text-xs text-amber-700 mt-3">{error}</p>}
    </div>
  );
}
