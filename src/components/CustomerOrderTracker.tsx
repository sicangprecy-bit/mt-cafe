import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Coffee,
  Bell,
  PackageCheck,
  Bike,
} from "lucide-react";
import { io } from "socket.io-client";
import WaitEstimate from "./WaitEstimate";
import { API_ORIGIN } from "../config";

const API_BASE_URL = API_ORIGIN;

type TrackedOrder = {
  id: number;
  orderNumber: string;
  orderType: "delivery" | "pickup";
  totalAmount: number;
  orderStatus: string;
  pickupTime?: string | null;
};

type Props = {
  // When given, this exact order is tracked (right after checkout).
  // When left out, the customer's latest active order is tracked.
  orderId?: string | number;
};

const STATUS_RANK: Record<string, number> = {
  pending: 0,
  confirmed: 0,
  preparing: 1,
  ready: 2,
  out_for_delivery: 3,
  completed: 4,
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for Delivery",
  completed: "Completed",
  cancelled: "Cancelled",
  canceled: "Cancelled",
};

const formatPickupTime = (iso: string) => {
  const date = new Date(iso);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  return sameDay
    ? `Today, ${time}`
    : `${date.toLocaleDateString(undefined, { weekday: "short" })}, ${time}`;
};

const isCancelled = (status: string) =>
  status === "cancelled" || status === "canceled";

export default function CustomerOrderTracker({ orderId }: Props) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [showReadyNotification, setShowReadyNotification] = useState(false);

  const previousStatus = useRef<string | null>(null);
  const trackedId = useRef<string | number | undefined>(orderId);
  trackedId.current = orderId;

  const refreshOrder = useCallback(async () => {
    const token = sessionStorage.getItem("mtCafeToken");

    if (!token) {
      setOrder(null);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/customer/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) return;

      const orders: TrackedOrder[] = data.orders || [];

      const latest =
        trackedId.current !== undefined
          ? orders.find((o) => String(o.id) === String(trackedId.current))
          : orders.find(
              (o) =>
                o.orderStatus !== "completed" && !isCancelled(o.orderStatus)
            );

      if (!latest) {
        setOrder(null);
        return;
      }

      // Only play the "ready" alert when the status changes while the
      // page is open, not every time the page loads.
      if (
        latest.orderStatus === "ready" &&
        previousStatus.current !== null &&
        previousStatus.current !== "ready"
      ) {
        setShowReadyNotification(true);

        try {
          const audio = new Audio(
            "https://res.cloudinary.com/dvhx82t8x/video/upload/v1777546762/Apple_Pay_Success_Sound_Effect_iufwm3.mp3"
          );
          void audio.play().catch(() => {});
        } catch {
          // Sound may be unavailable in some browsers.
        }
      }

      previousStatus.current = latest.orderStatus;
      setOrder(latest);
    } catch {
      // Keep showing the last known order if the connection drops.
    }
  }, []);

  useEffect(() => {
    previousStatus.current = null;
    void refreshOrder();

    const token = sessionStorage.getItem("mtCafeToken");

    const socket = io(API_BASE_URL, {
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      if (token) socket.emit("joinCustomerRoom", token);
    });

    socket.on("orderUpdated", () => void refreshOrder());
    socket.on("newNotification", () => void refreshOrder());

    // Backup in case a live update is missed.
    const interval = window.setInterval(() => void refreshOrder(), 20000);

    return () => {
      window.clearInterval(interval);
      socket.off("connect");
      socket.off("orderUpdated");
      socket.off("newNotification");
      socket.disconnect();
    };
  }, [orderId, refreshOrder]);

  if (!order) return null;

  const status = order.orderStatus;
  const cancelled = isCancelled(status);
  const isDelivery = order.orderType === "delivery";

  const steps = [
    { label: "Order Received", rank: 0, icon: Clock },
    { label: "Preparing", rank: 1, icon: Coffee },
    {
      label: isDelivery ? "Ready for Delivery" : "Ready for Pickup",
      rank: 2,
      icon: PackageCheck,
    },
    ...(isDelivery
      ? [{ label: "Out for Delivery", rank: 3, icon: Bike }]
      : []),
  ];

  const currentRank = cancelled ? -1 : STATUS_RANK[status] ?? 0;

  return (
    <>
      <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
        <div className="flex flex-wrap justify-between gap-4 items-center">
          <div>
            <p className="text-sm text-gray-500">Your Queue Number</p>
            <h2 className="text-4xl font-extrabold text-amber-700">
              {order.orderNumber}
            </h2>
          </div>

          <span className="px-4 py-2 rounded-full bg-amber-50 text-amber-800 text-sm font-bold">
            {STATUS_LABEL[status] || status}
          </span>
        </div>

        {["pending", "confirmed", "preparing"].includes(status) &&
          (order.pickupTime ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              Scheduled pickup:{" "}
              <strong>{formatPickupTime(order.pickupTime)}</strong>
            </div>
          ) : (
            <WaitEstimate orderId={order.id} />
          ))}

        {!cancelled && (
          <div className="border-t border-gray-100 pt-5">
            <h3 className="font-bold text-lg mb-4">Order Progress</h3>

            <div className="space-y-5">
              {steps.map((step) => {
                const Icon = step.icon;
                const completed = currentRank >= step.rank;

                return (
                  <div key={step.label} className="flex gap-3 items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        completed
                          ? "bg-amber-600 text-white"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      <Icon size={19} />
                    </div>

                    <div>
                      <p
                        className={`font-semibold ${
                          completed ? "text-gray-900" : "text-gray-400"
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-xs text-gray-500">
                        {completed ? "Completed" : "Waiting"}
                      </p>
                    </div>

                    {completed && (
                      <CheckCircle2
                        className="ml-auto text-green-600"
                        size={20}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="border-t border-gray-100 pt-4 text-sm text-gray-500">
          <p>
            Order Type:{" "}
            <strong className="capitalize text-gray-800">
              {order.orderType}
            </strong>
          </p>
          {order.pickupTime && (
            <p>
              Pickup Time:{" "}
              <strong className="text-gray-800">
                {formatPickupTime(order.pickupTime)}
              </strong>
            </p>
          )}
          <p>
            Total:{" "}
            <strong className="text-gray-800">
              ₱{Number(order.totalAmount).toFixed(2)}
            </strong>
          </p>
        </div>

        {status === "completed" && (
          <p className="rounded-xl bg-green-50 text-green-800 p-3 font-semibold">
            Your order has been completed. Thank you for ordering at M&T Cafe!
          </p>
        )}

        {cancelled && (
          <p className="rounded-xl bg-red-50 text-red-700 p-3 font-semibold">
            This order has been cancelled.
          </p>
        )}
      </section>

      {showReadyNotification && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-7 text-center shadow-2xl">
            <div className="mx-auto w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-4">
              <Bell size={30} />
            </div>

            <h2 className="text-2xl font-extrabold text-gray-900">
              Your Order Is Ready!
            </h2>

            <p className="text-gray-500 mt-2">
              Your order <strong>{order.orderNumber}</strong> is ready.
              {order.orderType === "pickup"
                ? " Please proceed to the counter."
                : " Your order is ready for the next delivery step."}
            </p>

            <button
              onClick={() => setShowReadyNotification(false)}
              className="mt-6 w-full rounded-xl bg-amber-600 hover:bg-amber-700 text-white py-3 font-bold"
            >
              Okay, Got It!
            </button>
          </div>
        </div>
      )}
    </>
  );
}
