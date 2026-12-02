import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { API_ORIGIN } from "../config";

// Shows "Estimated wait: ~12 min".
// Without orderId: the wait for a new order (checkout).
// With orderId: the wait for that order (tracker).
export default function WaitEstimate({
  orderId,
}: {
  orderId?: string | number;
}) {
  const [minutes, setMinutes] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const query = orderId ? `?orderId=${orderId}` : "";
        const response = await fetch(
          `${API_ORIGIN}/api/wait-estimate${query}`
        );
        const data = await response.json();

        if (!cancelled && response.ok && data.success) {
          setMinutes(data.minutes);
        }
      } catch {
        // Hide the note if the server can't be reached.
      }
    };

    void load();
    const timer = window.setInterval(load, 30000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [orderId]);

  if (minutes === null) return null;

  return (
    <div className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <Clock size={16} className="shrink-0" />
      <span>
        Estimated wait: <strong>~{minutes} min</strong>
      </span>
    </div>
  );
}
