import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  Coffee,
  CheckCircle2,
  XCircle,
  RefreshCw,
  MapPin,
  CreditCard,
  UserRound,
  AlertCircle,
  Search,
  LayoutGrid,
  List,
  Volume2,
  VolumeX,
  Bike,
  Store,
  ChevronDown,
  Phone,
  Mail,
  StickyNote,
  Flame,
  PackageCheck,
  Trash2,
  Tag,
  type LucideIcon,
} from "lucide-react";
import AdminShell, { CountUp } from "./AdminShell";
import { API_ORIGIN } from "../config";


const API_URL = `${API_ORIGIN}/api`;
const SOCKET_URL = API_ORIGIN;

/* ------------------------------------------------------------------ */
/* TYPES + DATA MAPPING                                                */
/* ------------------------------------------------------------------ */

type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Preparing"
  | "Ready"
  | "Completed"
  | "Cancelled"
  | "Out for Delivery";

type OrderItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
  note: string;
};

type CafeOrder = {
  id: string;
  queueNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: "Delivery" | "Pickup";
  isDelivery: boolean;
  deliveryAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  status: OrderStatus;
  createdAt: string;
  pickupTime: string | null;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  notes: string;
  promoCode: string;
};

function formatStatus(status: string): OrderStatus {
  const normalized = status.toLowerCase().replaceAll("_", " ");

  const statuses: Record<string, OrderStatus> = {
    pending: "Pending",
    confirmed: "Confirmed",
    preparing: "Preparing",
    ready: "Ready",
    completed: "Completed",
    cancelled: "Cancelled",
    canceled: "Cancelled",
    "out for delivery": "Out for Delivery",
  };

  return statuses[normalized] ?? "Pending";
}

// The server sends camelCase (orderNumber, customerName, orderType...).
// Older snake_case names are still accepted as a fallback.
function formatOrder(order: any): CafeOrder {
  const rawType = String(order.orderType ?? order.order_type ?? "pickup").toLowerCase();
  const isDelivery = rawType === "delivery";

  return {
    id: String(order.id),
    queueNumber: order.orderNumber ?? order.queueNumber ?? order.order_number ?? `ORD-${order.id}`,
    customerName: order.customerName ?? order.customer_name ?? order.full_name ?? "Customer",
    customerEmail: order.customerEmail ?? order.customer_email ?? order.email ?? "",
    customerPhone: order.customerPhone ?? order.customer_phone ?? order.phone ?? "",
    orderType: isDelivery ? "Delivery" : "Pickup",
    isDelivery,
    deliveryAddress: order.deliveryAddress ?? order.delivery_address ?? "",
    paymentMethod: order.paymentMethod ?? order.payment_method ?? "cash",
    paymentStatus: String(order.paymentStatus ?? order.payment_status ?? "pending"),
    status: formatStatus(order.status ?? order.order_status ?? "pending"),
    createdAt: order.createdAt ?? order.created_at,
    pickupTime: order.pickupTime ?? order.pickup_time ?? null,
    items: (order.items ?? []).map((item: any) => ({
      id: item.id,
      name: item.name ?? item.product_name ?? "Product",
      price: Number(item.price ?? item.product_price ?? 0),
      quantity: Number(item.quantity ?? 0),
      note: item.specialInstructions ?? item.special_instructions ?? "",
    })),
    subtotal: Number(order.subtotal ?? 0),
    discount: Number(order.discount ?? 0),
    deliveryFee: Number(order.deliveryFee ?? order.delivery_fee ?? 0),
    total: Number(order.total ?? order.total_amount ?? 0),
    notes: order.customerNotes ?? order.customer_notes ?? "",
    promoCode: order.promoCode ?? order.promo_code ?? "",
  };
}

/* ------------------------------------------------------------------ */
/* STATUS RULES (mirrors the server)                                   */
/* ------------------------------------------------------------------ */

const DATABASE_STATUS: Record<OrderStatus, string> = {
  Pending: "pending",
  Confirmed: "confirmed",
  Preparing: "preparing",
  Ready: "ready",
  Completed: "completed",
  Cancelled: "cancelled",
  "Out for Delivery": "out_for_delivery",
};

const ACTIVE: OrderStatus[] = ["Pending", "Confirmed", "Preparing", "Ready", "Out for Delivery"];

const STATUS_STYLE: Record<OrderStatus, { pill: string; dot: string }> = {
  Pending: { pill: "bg-yellow-100 text-yellow-800", dot: "bg-yellow-500" },
  Confirmed: { pill: "bg-purple-100 text-purple-800", dot: "bg-purple-500" },
  Preparing: { pill: "bg-blue-100 text-blue-800", dot: "bg-blue-500" },
  Ready: { pill: "bg-green-100 text-green-800", dot: "bg-green-500" },
  "Out for Delivery": { pill: "bg-orange-100 text-orange-800", dot: "bg-orange-500" },
  Completed: { pill: "bg-gray-100 text-gray-700", dot: "bg-gray-400" },
  Cancelled: { pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

function validMoves(order: CafeOrder): OrderStatus[] {
  switch (order.status) {
    case "Pending":
    case "Confirmed":
      return ["Preparing", "Cancelled"];
    case "Preparing":
      return ["Ready", "Cancelled"];
    case "Ready":
      return order.isDelivery ? ["Out for Delivery", "Completed"] : ["Completed"];
    case "Out for Delivery":
      return ["Completed"];
    default:
      return [];
  }
}

type Action = { to: OrderStatus; label: string; icon: LucideIcon; className: string };

function primaryAction(order: CafeOrder): Action | null {
  switch (order.status) {
    case "Pending":
    case "Confirmed":
      return { to: "Preparing", label: "Start Preparing", icon: Flame, className: "bg-blue-600 hover:bg-blue-700 text-white" };
    case "Preparing":
      return { to: "Ready", label: "Mark as Ready", icon: CheckCircle2, className: "bg-green-600 hover:bg-green-700 text-white" };
    case "Ready":
      return order.isDelivery
        ? { to: "Out for Delivery", label: "Send Out for Delivery", icon: Bike, className: "bg-orange-500 hover:bg-orange-600 text-white" }
        : { to: "Completed", label: "Complete Order", icon: PackageCheck, className: "bg-black hover:bg-gray-800 text-white" };
    case "Out for Delivery":
      return { to: "Completed", label: "Mark Delivered", icon: PackageCheck, className: "bg-black hover:bg-gray-800 text-white" };
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* SMALL HELPERS                                                       */
/* ------------------------------------------------------------------ */

const money = (value: number) =>
  `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const minutesSince = (iso: string, now: number) =>
  iso ? Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000)) : 0;

const formatElapsed = (minutes: number) => {
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m ago`;
};

const formatPickup = (iso: string) => {
  const date = new Date(iso);
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  return isToday(iso)
    ? `Today ${time}`
    : `${date.toLocaleDateString(undefined, { weekday: "short" })} ${time}`;
};

const isToday = (iso: string) => {
  if (!iso) return false;
  const d = new Date(iso);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
};

// A short two-tone "ding" for new orders (no audio file needed).
function playDing() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1320, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);

    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
    osc.onended = () => void ctx.close();
  } catch {
    /* sound is optional */
  }
}

/* ------------------------------------------------------------------ */
/* ORDER CARD                                                          */
/* ------------------------------------------------------------------ */

function ProgressBar({ order }: { order: CafeOrder }) {
  const steps = order.isDelivery
    ? ["Received", "Preparing", "Ready", "On the way", "Delivered"]
    : ["Received", "Preparing", "Ready", "Done"];

  const cancelled = order.status === "Cancelled";

  const rank: Record<OrderStatus, number> = {
    Pending: 0,
    Confirmed: 0,
    Preparing: 1,
    Ready: 2,
    "Out for Delivery": 3,
    Completed: steps.length - 1,
    Cancelled: -1,
  };

  const current = rank[order.status];

  return (
    <div className="flex gap-1.5" aria-label={`Progress: ${cancelled ? "Cancelled" : steps[current]}`}>
      {steps.map((label, index) => {
        const reached = !cancelled && index <= current;
        const isCurrent = !cancelled && index === current && order.status !== "Completed";

        return (
          <div key={label} className="flex-1" title={label}>
            <div
              className={`h-1.5 rounded-full transition-all duration-500 ${
                cancelled ? "bg-red-200" : reached ? "bg-black" : "bg-gray-200"
              } ${isCurrent ? "animate-pulse" : ""}`}
            />
          </div>
        );
      })}
    </div>
  );
}

function OrderCard({
  order,
  now,
  fresh,
  busy,
  canDrag,
  onMove,
  onAskCancel,
  onDragStart,
  onDragEnd,
}: {
  order: CafeOrder;
  now: number;
  fresh: boolean;
  busy: boolean;
  canDrag: boolean;
  onMove: (to: OrderStatus) => void;
  onAskCancel: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const [open, setOpen] = useState(false);

  const style = STATUS_STYLE[order.status];
  const action = primaryAction(order);
  const moves = validMoves(order);
  const minutes = minutesSince(order.pickupTime || order.createdAt, now);
  const waiting = order.status === "Pending" || order.status === "Confirmed" || order.status === "Preparing";
  const late = waiting && minutes >= 20;
  const slow = waiting && minutes >= 10 && !late;
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const active = ACTIVE.includes(order.status);

  return (
    <div
      draggable={canDrag}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", order.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`bg-white rounded-2xl border p-4 md:p-5 ${
        fresh ? "border-black ring-4 ring-black/10" : late ? "border-red-300" : "border-gray-200"
      } ${canDrag ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      {/* TOP */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-2xl font-black tracking-tight text-gray-900">{order.queueNumber}</h3>
            {fresh && (
              <span className="text-[10px] font-black uppercase tracking-wider bg-black text-white px-2 py-0.5 rounded-full animate-pulse">
                New
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1 min-w-0">
            <UserRound size={14} className="shrink-0" />
            <span className="truncate">{order.customerName}</span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${style.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${style.dot} ${active ? "animate-pulse" : ""}`} />
            {order.status}
          </span>

          <p className={`text-xs mt-2 ${late ? "text-red-600 font-bold" : slow ? "text-amber-600 font-semibold" : "text-gray-400"}`}>
            {order.pickupTime && waiting
              ? minutes > 0
                ? `${minutes}m past pickup time`
                : "Scheduled"
              : late
                ? `Waiting ${minutes}m`
                : formatElapsed(minutes)}
          </p>
        </div>
      </div>

      {/* CHIPS */}
      <div className="flex flex-wrap items-center gap-2 mt-3">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-bold px-2.5 py-1">
          {order.isDelivery ? <Bike size={13} /> : <Store size={13} />}
          {order.orderType}
        </span>

        {order.pickupTime && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-1">
            <Clock size={13} />
            Pickup {formatPickup(order.pickupTime)}
          </span>
        )}

        <span
          className={`inline-flex items-center gap-1.5 rounded-lg text-xs font-bold px-2.5 py-1 ${
            order.paymentStatus === "paid" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
          }`}
        >
          <CreditCard size={13} />
          <span className="capitalize">{order.paymentMethod}</span> · {order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
        </span>

        {order.notes && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1">
            <StickyNote size={13} />
            Note
          </span>
        )}
      </div>

      {/* PROGRESS */}
      <div className="mt-4">
        <ProgressBar order={order} />
      </div>

      {/* ITEMS PREVIEW */}
      <div className="mt-4 space-y-1.5">
        {order.items.slice(0, open ? undefined : 2).map((item, index) => (
          <div key={`${item.id}-${index}`} className="flex justify-between gap-3 text-sm">
            <span className="text-gray-700 min-w-0">
              <b className="text-gray-900">{item.quantity}×</b> {item.name}
              {open && item.note && <span className="block text-xs text-amber-700 mt-0.5">“{item.note}”</span>}
            </span>
            {open && <span className="font-semibold text-gray-800 shrink-0">{money(item.price * item.quantity)}</span>}
          </div>
        ))}

        {!open && order.items.length > 2 && (
          <p className="text-xs text-gray-400">+{order.items.length - 2} more item{order.items.length - 2 > 1 ? "s" : ""}</p>
        )}
      </div>

      {/* EXPANDED DETAILS */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-4 mt-4 border-t border-gray-100 space-y-3 text-sm">
              {order.isDelivery && (
                <div className="rounded-xl bg-gray-50 p-3 flex gap-2">
                  <MapPin size={17} className="text-gray-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-gray-400">DELIVERY ADDRESS</p>
                    <p className="text-gray-700 mt-0.5">{order.deliveryAddress || "No address provided"}</p>
                  </div>
                </div>
              )}

              {order.notes && (
                <div className="rounded-xl bg-amber-50 p-3 flex gap-2 text-amber-800">
                  <StickyNote size={17} className="shrink-0 mt-0.5" />
                  <p>{order.notes}</p>
                </div>
              )}

              <div className="flex flex-col gap-1.5 text-gray-500">
                {order.customerPhone && (
                  <a href={`tel:${order.customerPhone}`} className="inline-flex items-center gap-2 hover:text-black">
                    <Phone size={14} /> {order.customerPhone}
                  </a>
                )}
                {order.customerEmail && (
                  <a href={`mailto:${order.customerEmail}`} className="inline-flex items-center gap-2 hover:text-black break-all">
                    <Mail size={14} /> {order.customerEmail}
                  </a>
                )}
                {order.createdAt && (
                  <span className="inline-flex items-center gap-2">
                    <Clock size={14} /> {new Date(order.createdAt).toLocaleString()}
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-gray-50 p-3 space-y-1.5">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-800">{money(order.subtotal)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag size={13} /> Discount{order.promoCode ? ` (${order.promoCode})` : ""}
                    </span>
                    <span className="font-semibold">-{money(order.discount)}</span>
                  </div>
                )}
                {order.deliveryFee > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>Delivery fee</span>
                    <span className="font-semibold text-gray-800">{money(order.deliveryFee)}</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
        <div>
          <p className="text-[11px] text-gray-400 uppercase tracking-wider font-bold">
            Total · {itemCount} item{itemCount === 1 ? "" : "s"}
          </p>
          <p className="text-xl font-black text-gray-900">{money(order.total)}</p>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-black"
        >
          {open ? "Less" : "Details"}
          <ChevronDown size={15} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* ACTIONS */}
      {(action || moves.includes("Cancelled") || moves.includes("Completed")) && (
        <div className="flex flex-wrap gap-2 mt-4">
          {action && (
            <button
              disabled={busy}
              onClick={() => onMove(action.to)}
              className={`flex-1 min-w-[9rem] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-50 ${action.className}`}
            >
              {busy ? <RefreshCw size={16} className="animate-spin" /> : <action.icon size={16} />}
              {busy ? "Updating..." : action.label}
            </button>
          )}

          {order.status === "Ready" && order.isDelivery && (
            <button
              disabled={busy}
              onClick={() => onMove("Completed")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 px-4 py-3 text-sm font-bold disabled:opacity-50"
            >
              <CheckCircle2 size={16} />
              Complete
            </button>
          )}

          {moves.includes("Cancelled") && (
            <button
              disabled={busy}
              onClick={onAskCancel}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 px-4 py-3 text-sm font-bold disabled:opacity-50"
            >
              <XCircle size={16} />
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */

type Tab = "all" | "active" | "pending" | "preparing" | "ready" | "delivery" | "completed" | "cancelled";

const TABS: { key: Tab; label: string; match: (o: CafeOrder) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "active", label: "Active", match: (o) => ACTIVE.includes(o.status) },
  { key: "pending", label: "New", match: (o) => o.status === "Pending" || o.status === "Confirmed" },
  { key: "preparing", label: "Preparing", match: (o) => o.status === "Preparing" },
  { key: "ready", label: "Ready", match: (o) => o.status === "Ready" },
  { key: "delivery", label: "On the way", match: (o) => o.status === "Out for Delivery" },
  { key: "completed", label: "Completed", match: (o) => o.status === "Completed" },
  { key: "cancelled", label: "Cancelled", match: (o) => o.status === "Cancelled" },
];

const COLUMNS: { key: string; title: string; statuses: OrderStatus[]; target: OrderStatus | null; dot: string }[] = [
  { key: "new", title: "New", statuses: ["Pending", "Confirmed"], target: null, dot: "bg-yellow-500" },
  { key: "preparing", title: "Preparing", statuses: ["Preparing"], target: "Preparing", dot: "bg-blue-500" },
  { key: "ready", title: "Ready", statuses: ["Ready"], target: "Ready", dot: "bg-green-500" },
  { key: "out", title: "On the Way", statuses: ["Out for Delivery"], target: "Out for Delivery", dot: "bg-orange-500" },
  { key: "done", title: "Done", statuses: ["Completed"], target: "Completed", dot: "bg-gray-400" },
];

export default function CashierOrders() {
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "pickup" | "delivery">("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"board" | "list">(() =>
    typeof window !== "undefined" && window.innerWidth >= 1024 ? "board" : "list"
  );
  const [visible, setVisible] = useState(12);

  const [sound, setSound] = useState(() => {
    try {
      return localStorage.getItem("mtOrdersSound") !== "off";
    } catch {
      return true;
    }
  });
  const [live, setLive] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  const [confirmCancel, setConfirmCancel] = useState<CafeOrder | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);

  const knownIds = useRef<Set<string> | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const getToken = () => localStorage.getItem("mtCafeToken");

  const refreshOrders = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your staff login session has expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/staff/orders`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders.");
      }

      const received = data.orders ?? data.data ?? [];
      const mapped: CafeOrder[] = received.map(formatOrder);

      // Flash + ding for orders that appear while the page is open.
      if (knownIds.current) {
        const known = knownIds.current;
        const incoming = mapped.filter((o) => !known.has(o.id));

        if (incoming.length > 0) {
          const ids = incoming.map((o) => o.id);
          setFresh((prev) => new Set([...prev, ...ids]));
          if (soundRef.current) playDing();

          window.setTimeout(() => {
            setFresh((prev) => {
              const next = new Set(prev);
              ids.forEach((id) => next.delete(id));
              return next;
            });
          }, 9000);
        }
      }

      knownIds.current = new Set(mapped.map((o) => o.id));
      setOrders(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while loading orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshOrders(true);

    const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });

    socket.on("connect", () => setLive(true));
    socket.on("disconnect", () => setLive(false));
    socket.on("newOrder", () => void refreshOrders());
    socket.on("orderUpdated", () => void refreshOrders());

    // Keeps "waiting 12m" labels current.
    const clock = window.setInterval(() => setNow(Date.now()), 30000);

    return () => {
      window.clearInterval(clock);
      socket.disconnect();
    };
  }, [refreshOrders]);

  useEffect(() => {
    try {
      localStorage.setItem("mtOrdersSound", sound ? "on" : "off");
    } catch {
      /* ignore */
    }
  }, [sound]);

  // Back to the first page of results when filters change.
  useEffect(() => setVisible(12), [tab, typeFilter, search, view]);

  const changeStatus = async (order: CafeOrder, status: OrderStatus) => {
    if (!validMoves(order).includes(status)) {
      setError(`Order ${order.queueNumber} can't go from ${order.status} to ${status}.`);
      return;
    }

    const previous = order.status;

    // Update the screen right away, then confirm with the server.
    setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status } : o)));
    setUpdatingOrder(order.id);
    setError("");

    try {
      const response = await fetch(`${API_URL}/staff/orders/${order.id}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: DATABASE_STATUS[status] }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order status.");
      }

      await refreshOrders();
    } catch (err) {
      setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status: previous } : o)));
      setError(err instanceof Error ? err.message : "Unable to update order.");
    } finally {
      setUpdatingOrder(null);
    }
  };

  /* ---------- derived data ---------- */

  const term = search.trim().toLowerCase();

  const base = useMemo(
    () =>
      orders.filter((o) => {
        if (typeFilter === "delivery" && !o.isDelivery) return false;
        if (typeFilter === "pickup" && o.isDelivery) return false;
        if (!term) return true;

        return (
          o.queueNumber.toLowerCase().includes(term) ||
          o.customerName.toLowerCase().includes(term) ||
          o.customerEmail.toLowerCase().includes(term) ||
          o.customerPhone.toLowerCase().includes(term) ||
          o.items.some((item) => item.name.toLowerCase().includes(term))
        );
      }),
    [orders, term, typeFilter]
  );

  const tabCounts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.key, base.filter(t.match).length])) as Record<Tab, number>,
    [base]
  );

  const filtered = useMemo(() => base.filter(TABS.find((t) => t.key === tab)!.match), [base, tab]);

  const stats = useMemo(() => {
    const count = (statuses: OrderStatus[]) => orders.filter((o) => statuses.includes(o.status)).length;

    return [
      { label: "Pending", value: count(["Pending", "Confirmed"]), tab: "pending" as Tab, icon: Clock, tone: "bg-yellow-100 text-yellow-700" },
      { label: "Preparing", value: count(["Preparing"]), tab: "preparing" as Tab, icon: Flame, tone: "bg-blue-100 text-blue-700" },
      { label: "Ready", value: count(["Ready", "Out for Delivery"]), tab: "ready" as Tab, icon: PackageCheck, tone: "bg-green-100 text-green-700" },
      {
        label: "Done today",
        value: orders.filter((o) => o.status === "Completed" && isToday(o.createdAt)).length,
        tab: "completed" as Tab,
        icon: CheckCircle2,
        tone: "bg-gray-100 text-gray-700",
      },
    ];
  }, [orders]);

  const showBoard = view === "board" && tab !== "cancelled";
  const showOutColumn = orders.some((o) => o.isDelivery);
  const dragged = dragId ? orders.find((o) => o.id === dragId) : undefined;
  const draggedMoves = dragged ? validMoves(dragged) : [];

  const sortOldestFirst = (a: CafeOrder, b: CafeOrder) =>
    new Date(a.pickupTime || a.createdAt).getTime() -
    new Date(b.pickupTime || b.createdAt).getTime();

  const dropOn = (statusTarget: OrderStatus | null) => {
    if (!dragged || !statusTarget) return;
    if (dragged.status === statusTarget) return;
    void changeStatus(dragged, statusTarget);
  };

  const renderCard = (order: CafeOrder) => (
    <OrderCard
      order={order}
      now={now}
      fresh={fresh.has(order.id)}
      busy={updatingOrder === order.id}
      canDrag={showBoard && validMoves(order).length > 0 && updatingOrder !== order.id}
      onMove={(to) => void changeStatus(order, to)}
      onAskCancel={() => setConfirmCancel(order)}
      onDragStart={() => setDragId(order.id)}
      onDragEnd={() => {
        setDragId(null);
        setOverColumn(null);
      }}
    />
  );

  return (
    <AdminShell>
      <header className="admin-hero">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-400">M&T Cafe / Orders</p>
            <h1 className="text-3xl font-black text-gray-900 mt-1">Customer Orders</h1>
            <p className="text-sm text-gray-500 mt-1">
              Drag orders across the board or use the buttons to update their status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center gap-2 rounded-xl px-3.5 py-3 text-xs font-bold ${
                live ? "bg-green-500/20 text-green-300" : "bg-white/10 text-gray-300"
              }`}
            >
              <span className="relative flex h-2 w-2">
                {live && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-green-400" : "bg-gray-400"}`} />
              </span>
              {live ? "Live" : "Offline"}
            </span>

            <button
              onClick={() => {
                setSound((s) => !s);
                if (!sound) playDing();
              }}
              aria-label={sound ? "Mute new order sound" : "Unmute new order sound"}
              title={sound ? "New order sound: on" : "New order sound: off"}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold"
            >
              {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
              <span className="hidden sm:inline">{sound ? "Sound on" : "Muted"}</span>
            </button>

            <button
              onClick={() => void refreshOrders()}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-60"
            >
              <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[88rem] mx-auto p-5 md:p-9 space-y-6">
        {/* ERROR */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-red-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">Something went wrong</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
            <button onClick={() => setError("")} aria-label="Dismiss" className="p-1 rounded-lg hover:bg-red-100">
              <XCircle size={18} />
            </button>
          </div>
        )}

        {/* STAT CARDS (click to filter) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {stats.map((item) => {
            const Icon = item.icon;
            const selected = tab === item.tab;

            return (
              <button
                key={item.label}
                onClick={() => setTab(selected ? "all" : item.tab)}
                className={`text-left bg-white rounded-2xl border p-4 md:p-5 hover:-translate-y-1 hover:shadow-xl ${
                  selected ? "border-black ring-4 ring-black/10" : "border-gray-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.tone}`}>
                    <Icon size={20} />
                  </div>
                  {item.label === "Pending" && item.value > 0 && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-yellow-500" />
                    </span>
                  )}
                </div>

                <p className="text-gray-500 text-xs md:text-sm mt-4">{item.label}</p>
                <p className="text-3xl font-black mt-0.5 text-gray-900">
                  <CountUp value={item.value} duration={700} />
                </p>
              </button>
            );
          })}
        </div>

        {/* TOOLBAR */}
        <div className="bg-white rounded-2xl border border-gray-200 p-3 md:p-4 overflow-hidden space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order number, customer or item..."
                className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:border-black"
              />
            </div>

            <div className="flex gap-2">
              <div className="flex rounded-xl border border-gray-200 p-1">
                {(["all", "pickup", "delivery"] as const).map((option) => (
                  <button
                    key={option}
                    onClick={() => setTypeFilter(option)}
                    className={`px-3 py-2 rounded-lg text-sm font-bold capitalize transition ${
                      typeFilter === option ? "bg-black text-white" : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <div className="flex rounded-xl border border-gray-200 p-1">
                <button
                  onClick={() => setView("board")}
                  aria-label="Board view"
                  title="Board view"
                  className={`px-3 py-2 rounded-lg transition ${view === "board" ? "bg-black text-white" : "text-gray-600 hover:bg-gray-100"}`}
                >
                  <LayoutGrid size={18} />
                </button>
                <button
                  onClick={() => setView("list")}
                  aria-label="List view"
                  title="List view"
                  className={`px-3 py-2 rounded-lg transition ${view === "list" ? "bg-black text-white" : "text-gray-600 hover:bg-gray-100"}`}
                >
                  <List size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`relative shrink-0 px-4 py-2 rounded-full text-sm font-bold transition ${
                  tab === t.key ? "text-white" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab === t.key && (
                  <motion.span
                    layoutId="orders-tab"
                    className="absolute inset-0 rounded-full bg-black"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative flex items-center gap-2">
                  {t.label}
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                      tab === t.key ? "bg-white/20" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {tabCounts[t.key]}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* CONTENT */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <RefreshCw className="mx-auto animate-spin mb-3 text-gray-400" size={35} />
            <p className="font-semibold text-gray-700">Loading customer orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <Coffee className="mx-auto text-gray-300 mb-3" size={45} />
            <h2 className="font-bold text-xl">No Orders Yet</h2>
            <p className="text-gray-500 mt-1">Customer orders will appear here once they place an order.</p>
          </div>
        ) : showBoard ? (
          /* ---------- BOARD ---------- */
          <div>
            <div className="flex gap-4 overflow-x-auto pb-4 snap-x lg:snap-none">
              {COLUMNS.filter((c) => c.key !== "out" || showOutColumn).map((column) => {
                const inColumn = filtered
                  .filter((o) => column.statuses.includes(o.status))
                  .sort(column.key === "done" ? (a, b) => sortOldestFirst(b, a) : sortOldestFirst);

                const shown = column.key === "done" ? inColumn.slice(0, 8) : inColumn;
                const droppable = !!column.target && draggedMoves.includes(column.target);
                const hovering = overColumn === column.key && droppable;

                return (
                  <div
                    key={column.key}
                    onDragOver={(e) => {
                      if (!droppable) return;
                      e.preventDefault();
                      setOverColumn(column.key);
                    }}
                    onDragLeave={() => setOverColumn((c) => (c === column.key ? null : c))}
                    onDrop={(e) => {
                      e.preventDefault();
                      setOverColumn(null);
                      if (droppable) dropOn(column.target);
                    }}
                    className={`snap-start shrink-0 w-[85vw] sm:w-[22rem] lg:flex-1 lg:min-w-[17rem] rounded-3xl border-2 p-3 transition-all duration-200 ${
                      hovering
                        ? "border-black bg-gray-200 scale-[1.01]"
                        : droppable
                          ? "border-dashed border-gray-400 bg-gray-100"
                          : "border-gray-100 bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between px-2 pt-1 pb-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${column.dot}`} />
                        <h2 className="font-black text-gray-900">{column.title}</h2>
                      </div>
                      <span className="text-xs font-bold bg-white text-gray-600 rounded-full px-2.5 py-1 border border-gray-200">
                        {inColumn.length}
                      </span>
                    </div>

                    <div className="space-y-3 min-h-[6rem]">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {shown.map((order) => (
                          <motion.div
                            key={order.id}
                            layout
                            initial={{ opacity: 0, scale: 0.92, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          >
                            {renderCard(order)}
                          </motion.div>
                        ))}
                      </AnimatePresence>

                      {shown.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-gray-300 py-8 text-center text-sm text-gray-400">
                          {droppable ? "Drop here" : "Nothing here"}
                        </div>
                      )}

                      {column.key === "done" && inColumn.length > shown.length && (
                        <button
                          onClick={() => {
                            setView("list");
                            setTab("completed");
                          }}
                          className="w-full text-sm font-bold text-gray-500 hover:text-black py-2"
                        >
                          +{inColumn.length - shown.length} more in list view
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cancel drop zone appears while dragging */}
            <AnimatePresence>
              {dragged && draggedMoves.includes("Cancelled") && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverColumn("cancel");
                  }}
                  onDragLeave={() => setOverColumn((c) => (c === "cancel" ? null : c))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOverColumn(null);
                    setConfirmCancel(dragged);
                  }}
                  className={`mt-2 rounded-2xl border-2 border-dashed py-6 flex items-center justify-center gap-3 font-bold transition ${
                    overColumn === "cancel"
                      ? "border-red-500 bg-red-50 text-red-600 scale-[1.01]"
                      : "border-red-200 text-red-400"
                  }`}
                >
                  <Trash2 size={20} />
                  Drop here to cancel this order
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <Search className="mx-auto text-gray-300 mb-3" size={40} />
            <h2 className="font-bold text-lg">No orders match</h2>
            <p className="text-gray-500 text-sm mt-1">Try a different search or filter.</p>
          </div>
        ) : (
          /* ---------- LIST ---------- */
          <div>
            <div className="flex flex-wrap gap-5">
              <AnimatePresence mode="popLayout" initial={false}>
                {filtered.slice(0, visible).map((order) => (
                  <motion.div
                    key={order.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="w-full xl:w-[calc(50%-0.625rem)]"
                  >
                    {renderCard(order)}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {filtered.length > visible && (
              <div className="text-center mt-8">
                <button
                  onClick={() => setVisible((v) => v + 12)}
                  className="rounded-xl bg-black text-white px-6 py-3 text-sm font-bold"
                >
                  Show more ({filtered.length - visible} left)
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* CANCEL CONFIRMATION */}
      {confirmCancel && (
        <div
          className="fixed inset-0 z-50 bg-black/50 p-4 flex items-center justify-center"
          onClick={() => setConfirmCancel(null)}
        >
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto w-14 h-14 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-4">
              <XCircle size={28} />
            </div>

            <h2 className="text-xl font-black text-gray-900">Cancel order {confirmCancel.queueNumber}?</h2>
            <p className="text-sm text-gray-500 mt-2">
              {confirmCancel.customerName} will be notified. This can't be undone.
            </p>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setConfirmCancel(null)}
                className="flex-1 rounded-xl border border-gray-200 py-3 font-bold hover:bg-gray-50"
              >
                Keep order
              </button>

              <button
                onClick={() => {
                  const target = confirmCancel;
                  setConfirmCancel(null);
                  void changeStatus(target, "Cancelled");
                }}
                className="flex-1 rounded-xl bg-red-600 hover:bg-red-700 text-white py-3 font-bold"
              >
                Yes, cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
