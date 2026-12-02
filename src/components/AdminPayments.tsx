
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  CreditCard,
  Wallet,
  CheckCircle,
  Clock,
  XCircle,
  Receipt,
  ChevronDown,
  Loader2,
  AlertTriangle,
  Undo2,
} from "lucide-react";
import AdminShell from "./AdminShell";
import { useNavigate } from "react-router-dom";
import { API_ORIGIN } from "../config";

type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

type OrderItem = {
  product_name?: string;
  name?: string;
  quantity: number;
  product_price?: number | string;
  price?: number | string;
  subtotal?: number | string;
};

type Order = {
  id: number;
  order_number: string;
  user_id?: number;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  order_type?: string;
  subtotal?: number | string;
  discount?: number | string;
  delivery_fee?: number | string;
  total_amount?: number | string;
  payment_method?: string;
  payment_status: PaymentStatus;
  order_status?: string;
  created_at?: string;
  items?: OrderItem[];
};


const API_URL = `${API_ORIGIN}/api`;


const money = (value: number | string | undefined) =>
  `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value?: string) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const statusStyle = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-700";
    case "failed":
      return "bg-red-100 text-red-700";
    case "refunded":
      return "bg-purple-100 text-purple-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
};

// Wording and colors used by the popups for each payment status.
const STATUS_POPUP: Record<
  PaymentStatus,
  { label: string; question: string; hint: string; tone: string; button: string }
> = {
  paid: {
    label: "Paid",
    question: "Mark this order as Paid?",
    hint: "Only do this after you have received the customer's payment.",
    tone: "bg-green-100 text-green-600",
    button: "bg-green-600 hover:bg-green-700",
  },
  pending: {
    label: "Unpaid",
    question: "Mark this order as Unpaid?",
    hint: "The order will go back to waiting for payment.",
    tone: "bg-yellow-100 text-yellow-600",
    button: "bg-yellow-500 hover:bg-yellow-600",
  },
  failed: {
    label: "Failed",
    question: "Mark this payment as Failed?",
    hint: "Use this when the payment did not go through.",
    tone: "bg-red-100 text-red-600",
    button: "bg-red-600 hover:bg-red-700",
  },
  refunded: {
    label: "Refunded",
    question: "Mark this order as Refunded?",
    hint: "Use this after the money has been returned to the customer.",
    tone: "bg-purple-100 text-purple-600",
    button: "bg-purple-600 hover:bg-purple-700",
  },
};

const STATUS_ICON: Record<PaymentStatus, typeof CheckCircle> = {
  paid: CheckCircle,
  pending: Clock,
  failed: XCircle,
  refunded: Undo2,
};

// Convert backend response into the format used by this component.
const normalizeOrder = (order: any): Order => ({
  ...order,

  id: Number(order.id),

  order_number:
    order.order_number ||
    order.orderNumber ||
    `Order #${order.id}`,

  customer_name:
    order.customer_name ||
    order.customerName ||
    order.full_name ||
    order.fullName ||
    order.name ||
    "Customer",

  customer_email:
    order.customer_email ||
    order.customerEmail ||
    order.email ||
    "",

  customer_phone:
    order.customer_phone ||
    order.customerPhone ||
    order.phone ||
    "",

  total_amount:
    order.total_amount ??
    order.totalAmount ??
    order.total ??
    0,

  subtotal: order.subtotal ?? 0,
  discount: order.discount ?? 0,
  delivery_fee:
    order.delivery_fee ??
    order.deliveryFee ??
    0,

  payment_method:
    order.payment_method ||
    order.paymentMethod ||
    "Not specified",

  payment_status:
    order.payment_status ||
    order.paymentStatus ||
    "pending",

  created_at:
    order.created_at ||
    order.createdAt ||
    "",
});

export default function AdminPayments() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Popup asking the admin to confirm a status change.
  const [pendingChange, setPendingChange] = useState<{
    order: Order;
    status: PaymentStatus;
  } | null>(null);

  // Popup shown after a status change succeeded or failed.
  const [result, setResult] = useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");

  const getToken = () => sessionStorage.getItem("mtCafeToken");

  // ==========================================
  // LOAD PAYMENT RECORDS
  // ==========================================

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        setError("Your session has expired. Please sign in again.");
        setOrders([]);
        return;
      }

      const response = await fetch(`${API_URL}/staff/orders`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.message || "Unable to load payment records."
        );
      }

      const normalizedOrders = (
        Array.isArray(data.orders) ? data.orders : []
      ).map(normalizeOrder);

      setOrders(normalizedOrders);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading payments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // ==========================================
  // UPDATE PAYMENT STATUS
  // ==========================================

  // Opens the confirmation popup (replaces the browser's own alert box).
  const requestStatusChange = (order: Order, status: PaymentStatus) => {
    if (order.payment_status === status) return;
    setPendingChange({ order, status });
  };

  const updatePaymentStatus = async (
    orderId: number,
    paymentStatus: PaymentStatus
  ) => {
    setUpdatingId(orderId);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/staff/orders/${orderId}/payment`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ paymentStatus }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.message || "Unable to update payment status."
        );
      }

      const target = orders.find((order) => order.id === orderId);

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId
            ? { ...order, payment_status: paymentStatus }
            : order
        )
      );

      setResult({
        type: "success",
        title: `Marked as ${STATUS_POPUP[paymentStatus].label}`,
        message: `${
          target?.order_number || `Order #${orderId}`
        } is now ${STATUS_POPUP[paymentStatus].label.toLowerCase()}.`,
      });
    } catch (err) {
      setResult({
        type: "error",
        title: "Update failed",
        message:
          err instanceof Error
            ? err.message
            : "Something went wrong while updating payment.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmStatusChange = async () => {
    if (!pendingChange) return;

    const { order, status } = pendingChange;
    setPendingChange(null);
    await updatePaymentStatus(order.id, status);
  };

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        String(order.order_number || "")
          .toLowerCase()
          .includes(searchText) ||
        String(order.customer_name || "")
          .toLowerCase()
          .includes(searchText) ||
        String(order.customer_email || "")
          .toLowerCase()
          .includes(searchText);

      const matchesStatus =
        statusFilter === "all" ||
        order.payment_status === statusFilter;

      const method = String(order.payment_method || "").toLowerCase();

      const matchesMethod =
        methodFilter === "all" || method === methodFilter;

      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [orders, search, statusFilter, methodFilter]);

  // ==========================================
  // PAYMENT SUMMARY
  // ==========================================

  const totalPayments = orders.length;

  const paidOrders = orders.filter(
    (order) => order.payment_status === "paid"
  );

  const pendingCount = orders.filter(
    (order) => order.payment_status === "pending"
  ).length;

  const failedCount = orders.filter(
    (order) => order.payment_status === "failed"
  ).length;

  const refundedCount = orders.filter(
    (order) => order.payment_status === "refunded"
  ).length;

  const collectedRevenue = paidOrders.reduce(
    (total, order) => total + Number(order.total_amount || 0),
    0
  );

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <AdminShell>

      {/* HEADER */}
      <header className="admin-hero">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

          <div>
            <button
              onClick={() => navigate("/admin")}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-black mb-3 admin-back"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <p className="text-sm text-gray-400">
              M&T Cafe / Administration / Payments
            </p>

            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mt-1">
              Payment Management
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Review customer payments and update payment statuses.
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="flex items-center justify-center gap-2 bg-black text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-gray-800 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 md:p-9">

        {/* ALERTS */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Total Payments</p>
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                <Receipt size={20} />
              </div>
            </div>

            <h2 className="text-2xl font-black mt-4">
              {totalPayments}
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              All recorded orders
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Collected Revenue</p>
              <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
                <Wallet size={20} />
              </div>
            </div>

            <h2 className="text-2xl font-black mt-4">
              {money(collectedRevenue)}
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Orders marked as paid
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Pending Payments</p>
              <div className="w-10 h-10 rounded-xl bg-yellow-100 text-yellow-700 flex items-center justify-center">
                <Clock size={20} />
              </div>
            </div>

            <h2 className="text-2xl font-black mt-4">
              {pendingCount}
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Awaiting payment confirmation
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Failed / Refunded</p>
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
                <XCircle size={20} />
              </div>
            </div>

            <h2 className="text-2xl font-black mt-4">
              {failedCount + refundedCount}
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              {failedCount} failed · {refundedCount} refunded
            </p>
          </div>

        </div>

        {/* PAYMENT RECORDS */}
        <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">

          <div className="p-5 md:p-6 border-b border-gray-200">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

              <div>
                <h2 className="text-lg font-black text-gray-900">
                  Payment Records
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  {filteredOrders.length} record(s) found
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">

                {/* SEARCH */}
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search order or customer..."
                    className="w-full sm:w-64 pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-black"
                  />
                </div>

                {/* STATUS FILTER */}
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="w-full appearance-none bg-white border border-gray-200 rounded-xl py-3 pl-4 pr-10 text-sm outline-none focus:border-black"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>

                  <ChevronDown
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500"
                  />
                </div>

                {/* METHOD FILTER */}
                <div className="relative">
                  <select
                    value={methodFilter}
                    onChange={(event) => setMethodFilter(event.target.value)}
                    className="w-full appearance-none bg-white border border-gray-200 rounded-xl py-3 pl-4 pr-10 text-sm outline-none focus:border-black"
                  >
                    <option value="all">All Methods</option>
                    <option value="cash">Cash</option>
                    <option value="gcash">GCash</option>
                  </select>

                  <ChevronDown
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500"
                  />
                </div>

              </div>
            </div>
          </div>

          {/* LOADING */}
          {loading ? (
            <div className="p-12 text-center text-gray-500">
              <RefreshCw
                size={25}
                className="animate-spin mx-auto mb-3"
              />
              Loading payment records...
            </div>

          ) : filteredOrders.length === 0 ? (

            /* EMPTY STATE */
            <div className="p-12 text-center">
              <CreditCard
                size={38}
                className="mx-auto text-gray-300 mb-3"
              />

              <h3 className="font-bold text-gray-800">
                No payment records found
              </h3>

              <p className="text-sm text-gray-500 mt-1">
                Try changing your search or filters.
              </p>
            </div>

          ) : (

            /* PAYMENT TABLE */
            <>
            {/* PHONE: PAYMENT CARDS */}
            <div className="md:hidden divide-y divide-gray-100">
              {filteredOrders.map((order) => (
                <div key={order.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-gray-900">
                        {order.order_number || `Order #${order.id}`}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatDate(order.created_at)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${statusStyle(
                        order.payment_status
                      )}`}
                    >
                      {order.payment_status || "pending"}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 truncate">
                        {order.customer_name || "Customer"}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {order.customer_email || "No email"}
                      </p>
                    </div>

                    <p className="text-xl font-black text-gray-900 shrink-0">
                      {money(order.total_amount)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 bg-gray-50 rounded-xl p-3">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold capitalize">
                      <CreditCard size={16} className="text-gray-400" />
                      {order.payment_method || "Not specified"}
                    </span>

                    <select
                      value={order.payment_status || "pending"}
                      disabled={updatingId === order.id}
                      onChange={(event) =>
                        requestStatusChange(
                          order,
                          event.target.value as PaymentStatus
                        )
                      }
                      className="border border-gray-200 rounded-lg px-3 py-2 text-base bg-white outline-none focus:border-black disabled:opacity-50"
                    >
                      <option value="pending">Unpaid</option>
                      <option value="paid">Paid</option>
                      <option value="failed">Failed</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>

                  {updatingId === order.id && (
                    <p className="text-xs text-gray-400">Updating...</p>
                  )}
                </div>
              ))}
            </div>

            {/* COMPUTER: TABLE */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">

                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-6 py-4">Order</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Method</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Payment Status</th>
                    <th className="px-6 py-4">Update Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map((order) => (

                    <tr key={order.id} className="hover:bg-gray-50">

                      {/* ORDER */}
                      <td className="px-6 py-5">
                        <p className="font-bold text-gray-900">
                          {order.order_number || `Order #${order.id}`}
                        </p>

                        <p className="text-xs text-gray-400 mt-1">
                          ID: {order.id}
                        </p>
                      </td>

                      {/* CUSTOMER */}
                      <td className="px-6 py-5">
                        <p className="font-semibold text-gray-800">
                          {order.customer_name || "Customer"}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {order.customer_email || "No email"}
                        </p>
                      </td>

                      {/* METHOD */}
                      <td className="px-6 py-5">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold capitalize">
                          <CreditCard size={16} className="text-gray-400" />
                          {order.payment_method || "Not specified"}
                        </span>
                      </td>

                      {/* AMOUNT */}
                      <td className="px-6 py-5 font-bold text-gray-900">
                        {money(order.total_amount)}
                      </td>

                      {/* DATE */}
                      <td className="px-6 py-5 text-sm text-gray-500">
                        {formatDate(order.created_at)}
                      </td>

                      {/* PAYMENT STATUS */}
                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${statusStyle(
                            order.payment_status
                          )}`}
                        >
                          {order.payment_status || "pending"}
                        </span>
                      </td>

                      {/* UPDATE STATUS */}
                      <td className="px-6 py-5">
                        <select
                          value={order.payment_status || "pending"}
                          disabled={updatingId === order.id}
                          onChange={(event) =>
                            requestStatusChange(
                              order,
                              event.target.value as PaymentStatus
                            )
                          }
                          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-black disabled:opacity-50"
                        >
                          <option value="pending">Unpaid</option>
                          <option value="paid">Paid</option>
                          <option value="failed">Failed</option>
                          <option value="refunded">Refunded</option>
                        </select>

                        {updatingId === order.id && (
                          <p className="text-xs text-gray-400 mt-1">
                            Updating...
                          </p>
                        )}
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}

        </section>

        {/* PAYMENT NOTE */}
        <div className="mt-6 bg-blue-50 border border-blue-100 rounded-xl p-4">
          <div className="flex gap-3">

            <CheckCircle
              size={19}
              className="text-blue-600 shrink-0 mt-0.5"
            />

            <div>
              <p className="text-sm font-bold text-blue-900">
                Payment confirmation reminder
              </p>

              <p className="text-sm text-blue-800 mt-1 leading-relaxed">
                For GCash payments, verify the customer's payment through
                your actual GCash transaction records before marking an
                order as Paid. This page updates the status in your cafe
                database. It does not automatically verify GCash payments.
              </p>
            </div>

          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-10">
          © 2026 M&T Cafe. Payment Management.
        </p>

      </main>

      {/* CONFIRM POPUP */}
      <AnimatePresence>
        {pendingChange && (() => {
          const info = STATUS_POPUP[pendingChange.status];
          const Icon = STATUS_ICON[pendingChange.status];

          return (
            <motion.div
              key="confirm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
              onClick={() => setPendingChange(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 12 }}
                transition={{ type: "spring", stiffness: 300, damping: 24 }}
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl"
              >
                <div
                  className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${info.tone}`}
                >
                  <Icon size={30} />
                </div>

                <h2 className="text-xl font-black text-gray-900">
                  {info.question}
                </h2>

                <div className="mt-4 rounded-2xl bg-gray-50 p-4 text-left text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-500">Order</span>
                    <span className="font-bold text-gray-900">
                      {pendingChange.order.order_number}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between gap-3">
                    <span className="text-gray-500">Customer</span>
                    <span className="truncate font-semibold text-gray-900">
                      {pendingChange.order.customer_name}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between gap-3">
                    <span className="text-gray-500">Amount</span>
                    <span className="font-bold text-gray-900">
                      {money(pendingChange.order.total_amount)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-gray-500">Status</span>
                    <span className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusStyle(
                          pendingChange.order.payment_status
                        )}`}
                      >
                        {pendingChange.order.payment_status === "pending"
                          ? "Unpaid"
                          : STATUS_POPUP[pendingChange.order.payment_status]
                              .label}
                      </span>
                      <span className="text-gray-400">→</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusStyle(
                          pendingChange.status
                        )}`}
                      >
                        {info.label}
                      </span>
                    </span>
                  </div>
                </div>

                <p className="mt-4 flex items-start gap-2 text-left text-xs text-gray-500">
                  <AlertTriangle
                    size={15}
                    className="mt-0.5 shrink-0 text-gray-400"
                  />
                  {info.hint}
                </p>

                <div className="mt-6 flex gap-3">
                  <button
                    onClick={() => setPendingChange(null)}
                    className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={confirmStatusChange}
                    className={`flex-1 rounded-xl py-3 text-sm font-bold text-white ${info.button}`}
                  >
                    Yes, mark {info.label.toLowerCase()}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* SAVING POPUP */}
      <AnimatePresence>
        {updatingId !== null && (
          <motion.div
            key="saving"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40"
          >
            <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 shadow-2xl">
              <Loader2 size={22} className="animate-spin" />
              <span className="text-sm font-bold text-gray-800">
                Updating payment...
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RESULT POPUP */}
      <AnimatePresence>
        {result && (
          <motion.div
            key="result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4"
            onClick={() => setResult(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl"
            >
              <div
                className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                  result.type === "success"
                    ? "bg-green-100 text-green-600"
                    : "bg-red-100 text-red-600"
                }`}
              >
                {result.type === "success" ? (
                  <CheckCircle size={32} />
                ) : (
                  <XCircle size={32} />
                )}
              </div>

              <h2 className="text-xl font-black text-gray-900">
                {result.title}
              </h2>

              <p className="mt-2 text-sm text-gray-500">{result.message}</p>

              <button
                onClick={() => setResult(null)}
                className="mt-6 w-full rounded-xl bg-black py-3 text-sm font-bold text-white hover:bg-gray-800"
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
