import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  Coffee,
  Users,
  CreditCard,
  ChartColumn,
  Settings,
  ArrowRight,
  ArrowUpRight,
  Store,
  Camera,
  Mail,
  Wallet,
  Receipt,
  Flame,
  RefreshCw,
  Trophy,
  type LucideIcon,
} from "lucide-react";

import AdminShell, { CountUp } from "./AdminShell";
import { API_ORIGIN } from "../config";


const API_URL = `${API_ORIGIN}/api`;

type OrderItem = { name: string; quantity: number; subtotal: number };

type StaffOrder = {
  id: number;
  orderNumber: string;
  customerName: string;
  orderType: "delivery" | "pickup";
  total: number;
  paymentStatus: string;
  status: string;
  createdAt: string;
  items: OrderItem[];
};

type Module = {
  title: string;
  description: string;
  icon: LucideIcon;
  path: string;
};

const MODULES: Module[] = [
  { title: "Orders", description: "View and manage customer orders.", icon: ShoppingBag, path: "/cashier/orders" },
  { title: "Products", description: "Manage your cafe menu and products.", icon: Coffee, path: "/admin/products" },
  { title: "Categories", description: "Organize your menu categories.", icon: Store, path: "/admin/categories" },
  { title: "Customers", description: "View registered customer accounts.", icon: Users, path: "/admin/customers" },
  { title: "Payments", description: "Review customer payment information.", icon: CreditCard, path: "/admin/payments" },
  { title: "Reports", description: "View cafe sales and reports.", icon: ChartColumn, path: "/admin/reports" },
  { title: "Photo Wall", description: "Review and remove customer photos.", icon: Camera, path: "/admin/photos" },
  { title: "Messages", description: "Read messages from the Contact page.", icon: Mail, path: "/admin/messages" },
  { title: "Settings", description: "Manage administrator settings.", icon: Settings, path: "/admin/settings" },
];

const ACTIVE_STATUSES = ["pending", "confirmed", "preparing", "ready", "out_for_delivery"];

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 ring-amber-200" },
  confirmed: { label: "Confirmed", className: "bg-sky-50 text-sky-700 ring-sky-200" },
  preparing: { label: "Preparing", className: "bg-orange-50 text-orange-700 ring-orange-200" },
  ready: { label: "Ready", className: "bg-green-50 text-green-700 ring-green-200" },
  out_for_delivery: { label: "On the way", className: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  completed: { label: "Completed", className: "bg-gray-100 text-gray-600 ring-gray-200" },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-600 ring-red-200" },
  canceled: { label: "Cancelled", className: "bg-red-50 text-red-600 ring-red-200" },
};

const peso = (value: number) =>
  `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

const isCancelled = (status: string) => status === "cancelled" || status === "canceled";

const timeAgo = (value: string) => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};

export default function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const navigate = useNavigate();

  const adminUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("mtCafeUser") || "{}");
    } catch {
      return {};
    }
  })();

  const adminName: string = adminUser.fullName || adminUser.full_name || "Administrator";

  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    const headers = {
      Authorization: `Bearer ${localStorage.getItem("mtCafeToken") || ""}`,
    };

    try {
      const [orderRes, messageRes] = await Promise.all([
        fetch(`${API_URL}/staff/orders`, { headers }),
        fetch(`${API_URL}/staff/contact-messages`, { headers }),
      ]);

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
        throw new Error(orderData.message || "Unable to load orders.");
      }
      setOrders(orderData.orders || []);

      // Messages are optional for the dashboard; ignore a failure here.
      try {
        const messageData = await messageRes.json();
        if (messageRes.ok && messageData.success) {
          setUnreadMessages(
            (messageData.messages || []).filter((m: { isRead: boolean }) => !m.isRead).length
          );
        }
      } catch {
        /* ignore */
      }

      setError("");
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  const stats = useMemo(() => {
    const today = dayKey(new Date());
    const live = orders.filter((o) => !isCancelled(o.status));

    const todays = live.filter((o) => dayKey(new Date(o.createdAt)) === today);
    const paid = (list: StaffOrder[]) =>
      list.filter((o) => o.paymentStatus === "paid").reduce((sum, o) => sum + Number(o.total || 0), 0);

    // Last 7 days of paid revenue.
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      const key = dayKey(date);
      const dayOrders = live.filter((o) => dayKey(new Date(o.createdAt)) === key);
      return {
        label: date.toLocaleDateString(undefined, { weekday: "short" }),
        revenue: paid(dayOrders),
        isToday: key === today,
      };
    });

    // Best sellers by quantity.
    const sold = new Map<string, { quantity: number; revenue: number }>();
    for (const order of live) {
      for (const item of order.items || []) {
        const entry = sold.get(item.name) || { quantity: 0, revenue: 0 };
        entry.quantity += Number(item.quantity || 0);
        entry.revenue += Number(item.subtotal || 0);
        sold.set(item.name, entry);
      }
    }
    const topSellers = [...sold.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const active = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
    const pendingPayment = live.filter((o) => o.paymentStatus !== "paid" && o.status !== "completed");

    return {
      todayRevenue: paid(todays),
      todayOrders: todays.length,
      active,
      pendingPayment: pendingPayment.length,
      days,
      maxRevenue: Math.max(...days.map((d) => d.revenue), 1),
      weekRevenue: days.reduce((sum, d) => sum + d.revenue, 0),
      topSellers,
    };
  }, [orders]);

  const badgeFor = (title: string) => {
    if (title === "Orders") return stats.active.length;
    if (title === "Messages") return unreadMessages;
    return 0;
  };

  const statCards = [
    {
      label: "Today's Revenue",
      num: stats.todayRevenue, format: peso,
      hint: "Paid orders today",
      icon: Wallet,
      dark: true,
    },
    {
      label: "Orders Today",
      num: stats.todayOrders,
      hint: "Excludes cancelled",
      icon: Receipt,
    },
    {
      label: "Active Orders",
      num: stats.active.length,
      hint: "Being prepared or delivered",
      icon: Flame,
    },
    {
      label: "Unread Messages",
      num: unreadMessages,
      hint: "From the Contact page",
      icon: Mail,
    },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <AdminShell onLogout={onLogout}>
      <main className="p-5 md:p-9 space-y-6 md:space-y-8">
          {/* HERO */}
          <section className="relative overflow-hidden bg-[#171717] text-white rounded-3xl p-6 md:p-9">
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/5" />
            <div className="absolute -right-4 -bottom-24 w-56 h-56 rounded-full bg-white/5" />

            <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-gray-400 text-sm mb-2">
                  {new Date().toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <h1 className="text-2xl md:text-4xl font-black leading-tight">
                  {greeting}, {adminName.split(" ")[0]}.
                </h1>
                <p className="text-gray-300 text-sm mt-3 leading-relaxed">
                  {stats.active.length > 0
                    ? `You have ${stats.active.length} active order${stats.active.length > 1 ? "s" : ""} right now.`
                    : "No active orders right now. Enjoy the quiet."}
                  {unreadMessages > 0 &&
                    ` ${unreadMessages} unread message${unreadMessages > 1 ? "s" : ""} waiting.`}
                </p>
              </div>

              <div className="flex items-center gap-3 self-start md:self-auto">
                <button
                  onClick={() => {
                    setLoading(true);
                    void load();
                  }}
                  aria-label="Refresh"
                  className="p-3.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition"
                >
                  <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                </button>

                <button
                  onClick={() => navigate("/cashier/orders")}
                  className="bg-white text-black px-6 py-3.5 rounded-xl font-bold text-sm hover:bg-gray-200 transition flex items-center gap-2"
                >
                  Manage Orders
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          </section>

          {error && (
            <div className="p-4 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>
          )}

          {/* STAT CARDS */}
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.label}
                  className={`rounded-2xl p-4 md:p-6 border ${
                    card.dark
                      ? "bg-black text-white border-black"
                      : "bg-white text-gray-900 border-gray-200"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      card.dark ? "bg-white/15" : "bg-gray-100"
                    }`}
                  >
                    <Icon size={20} />
                  </div>

                  <p className={`text-xs md:text-sm mt-4 ${card.dark ? "text-gray-400" : "text-gray-500"}`}>
                    {card.label}
                  </p>

                  <h3 className="text-2xl md:text-3xl font-black mt-1 break-words">
                    {loading && orders.length === 0 ? "…" : <CountUp value={card.num} format={card.format} />}
                  </h3>

                  <p className={`text-[11px] mt-1 ${card.dark ? "text-gray-500" : "text-gray-400"}`}>
                    {card.hint}
                  </p>
                </div>
              );
            })}
          </section>

          {/* CHART + LIVE ORDERS */}
          <section className="grid grid-cols-1 xl:grid-cols-5 gap-5 md:gap-6">
            {/* REVENUE CHART */}
            <div className="xl:col-span-3 bg-white border border-gray-200 rounded-3xl p-5 md:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-black text-lg text-gray-900">Revenue, last 7 days</h3>
                  <p className="text-sm text-gray-500 mt-0.5">Paid orders only</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">This week</p>
                  <p className="text-xl font-black text-gray-900"><CountUp value={stats.weekRevenue} format={peso} /></p>
                </div>
              </div>

              <div className="mt-8 flex items-end gap-2 md:gap-4 h-52">
                {stats.days.map((day) => {
                  const height = Math.max((day.revenue / stats.maxRevenue) * 100, day.revenue > 0 ? 6 : 2);

                  return (
                    <div key={day.label + day.isToday} className="flex-1 flex flex-col items-center justify-end h-full group">
                      <span className="text-[10px] md:text-xs font-bold text-gray-900 mb-1.5 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                        {peso(day.revenue)}
                      </span>
                      <div
                        style={{ height: `${height}%` }}
                        className={`w-full rounded-t-xl transition-all duration-500 ${
                          day.isToday ? "bg-black" : "bg-gray-200 group-hover:bg-gray-400"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2 md:gap-4 mt-3 border-t border-gray-100 pt-3">
                {stats.days.map((day) => (
                  <span
                    key={day.label + day.isToday}
                    className={`flex-1 text-center text-xs ${
                      day.isToday ? "font-black text-black" : "text-gray-400"
                    }`}
                  >
                    {day.isToday ? "Today" : day.label}
                  </span>
                ))}
              </div>
            </div>

            {/* LIVE ORDERS */}
            <div className="xl:col-span-2 bg-white border border-gray-200 rounded-3xl p-5 md:p-7 flex flex-col">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-black text-lg text-gray-900 flex items-center gap-2">
                    Live Orders
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
                    </span>
                  </h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {updatedAt ? `Updated ${updatedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Loading…"}
                  </p>
                </div>

                <button
                  onClick={() => navigate("/cashier/orders")}
                  className="text-sm font-bold text-gray-900 flex items-center gap-1 hover:underline"
                >
                  View all
                  <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="mt-5 flex-1 space-y-3">
                {stats.active.length === 0 ? (
                  <div className="h-full min-h-[10rem] flex flex-col items-center justify-center text-center text-gray-400">
                    <Coffee size={32} className="mb-2 text-gray-300" />
                    <p className="text-sm">No active orders</p>
                  </div>
                ) : (
                  stats.active.slice(0, 5).map((order) => {
                    const style = STATUS_STYLE[order.status] || STATUS_STYLE.pending;

                    return (
                      <div
                        key={order.id}
                        className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 border border-gray-100"
                      >
                        <div className="w-11 h-11 rounded-xl bg-black text-white flex items-center justify-center font-black text-sm shrink-0">
                          {String(order.orderNumber).slice(-3)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm text-gray-900 truncate">{order.customerName}</p>
                          <p className="text-xs text-gray-500">
                            {peso(Number(order.total))} · <span className="capitalize">{order.orderType}</span> ·{" "}
                            {timeAgo(order.createdAt)}
                          </p>
                        </div>

                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ring-1 ring-inset shrink-0 ${style.className}`}>
                          {style.label}
                        </span>
                      </div>
                    );
                  })
                )}

                {stats.active.length > 5 && (
                  <p className="text-xs text-center text-gray-400">
                    +{stats.active.length - 5} more in the orders page
                  </p>
                )}
              </div>

              {stats.pendingPayment > 0 && (
                <div className="mt-4 rounded-xl bg-amber-50 text-amber-800 text-xs font-semibold px-4 py-3">
                  {stats.pendingPayment} order{stats.pendingPayment > 1 ? "s" : ""} not yet marked as paid
                </div>
              )}
            </div>
          </section>

          {/* TOP SELLERS */}
          <section className="bg-white border border-gray-200 rounded-3xl p-5 md:p-7">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                <Trophy size={19} />
              </div>
              <div>
                <h3 className="font-black text-lg text-gray-900">Best Sellers</h3>
                <p className="text-sm text-gray-500">Most ordered items overall</p>
              </div>
            </div>

            {stats.topSellers.length === 0 ? (
              <p className="text-sm text-gray-400 py-4">Sales will appear here once orders come in.</p>
            ) : (
              <div className="space-y-4">
                {stats.topSellers.map((item, index) => (
                  <div key={item.name} className="flex items-center gap-4">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black shrink-0 ${
                        index === 0 ? "bg-black text-white" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {index + 1}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="font-bold text-gray-900 truncate">{item.name}</span>
                        <span className="text-gray-500 shrink-0">{item.quantity} sold</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 mt-2 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-black transition-all duration-700"
                          style={{ width: `${(item.quantity / stats.topSellers[0].quantity) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* QUICK ACCESS */}
          <section>
            <div className="mb-4">
              <h2 className="text-xl font-black text-gray-900">Quick Access</h2>
              <p className="text-sm text-gray-500 mt-1">Jump to any part of your cafe.</p>
            </div>

            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 md:gap-5">
              {MODULES.map((item) => {
                const Icon = item.icon;
                const badge = badgeFor(item.title);

                return (
                  <button
                    key={item.title}
                    onClick={() => navigate(item.path)}
                    className="relative bg-white border border-gray-200 rounded-2xl p-4 md:p-6 text-left hover:shadow-xl hover:-translate-y-0.5 hover:border-black transition group active:scale-95"
                  >
                    {badge > 0 && (
                      <span className="absolute top-3 right-3 min-w-[22px] h-[22px] px-1.5 rounded-full bg-black text-white text-[11px] font-black flex items-center justify-center">
                        {badge}
                      </span>
                    )}

                    <div className="w-11 h-11 md:w-12 md:h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-3 md:mb-5 group-hover:bg-black group-hover:text-white transition">
                      <Icon size={23} />
                    </div>

                    <h3 className="font-bold text-base md:text-lg text-gray-900">{item.title}</h3>

                    <p className="hidden md:block text-sm text-gray-500 mt-2 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="hidden md:flex items-center gap-2 text-sm font-bold text-gray-900 mt-5">
                      Open Section
                      <ArrowRight size={16} className="group-hover:translate-x-1 transition" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <p className="text-center text-xs text-gray-400 pt-4">
            © 2026 M&T Cafe. Administration Panel.
          </p>
      </main>
    </AdminShell>
  );
}
