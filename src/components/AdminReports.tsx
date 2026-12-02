
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  ChartColumn,
  Wallet,
  ShoppingBag,
  CheckCircle,
  Clock,
  XCircle,
  Coffee,
  CreditCard,
} from "lucide-react";
import AdminShell from "./AdminShell";
import { useNavigate } from "react-router-dom";
import { API_ORIGIN } from "../config";

type DateFilter = "today" | "week" | "month" | "all";

type OrderItem = {
  product_name?: string;
  name?: string;
  product_price?: number | string;
  price?: number | string;
  quantity?: number | string;
  subtotal?: number | string;
};

type Order = {
  id: number;
  order_number?: string;
  customer_name?: string;
  total_amount?: number | string;
  payment_method?: string;
  payment_status?: string;
  order_status?: string;
  created_at?: string;
  items?: OrderItem[];
};


const API_URL = `${API_ORIGIN}/api`;


const money = (value: number) =>
  `₱${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const normalizeOrder = (order: any): Order => ({
  ...order,
  id: Number(order.id),
  order_number: order.order_number || order.orderNumber || "",
  customer_name:
    order.customer_name ||
    order.customerName ||
    order.full_name ||
    order.fullName ||
    "Customer",
  total_amount:
    order.total_amount ??
    order.totalAmount ??
    order.total ??
    0,
  payment_method:
    order.payment_method ||
    order.paymentMethod ||
    "Not specified",
  payment_status:
    String(order.payment_status || order.paymentStatus || "pending").toLowerCase(),
  order_status:
    String(order.order_status || order.orderStatus || "pending").toLowerCase(),
  created_at: order.created_at || order.createdAt || "",
  items: Array.isArray(order.items) ? order.items : [],
});

const getStartOfDay = (date: Date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

const getStartOfWeek = (date: Date) => {
  const result = getStartOfDay(date);
  const day = result.getDay();
  const difference = day === 0 ? 6 : day - 1;
  result.setDate(result.getDate() - difference);
  return result;
};

const getStartOfMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);

const formatShortDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
};

export default function AdminReports() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("month");
  const [search, setSearch] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("mtCafeToken");

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`${API_URL}/staff/orders`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to load sales reports.");
      }

      const normalized = (
        Array.isArray(data.orders) ? data.orders : []
      ).map(normalizeOrder);

      setOrders(normalized);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading reports."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    const now = new Date();

    let startDate: Date | null = null;

    if (dateFilter === "today") {
      startDate = getStartOfDay(now);
    } else if (dateFilter === "week") {
      startDate = getStartOfWeek(now);
    } else if (dateFilter === "month") {
      startDate = getStartOfMonth(now);
    }

    return orders.filter((order) => {
      if (!order.created_at) return dateFilter === "all";

      const orderDate = new Date(order.created_at);

      if (Number.isNaN(orderDate.getTime())) return false;

      return !startDate || orderDate >= startDate;
    });
  }, [orders, dateFilter]);

  const paidOrders = filteredOrders.filter(
    (order) => order.payment_status === "paid"
  );

  const completedOrders = filteredOrders.filter(
    (order) =>
      order.order_status === "completed" ||
      order.order_status === "complete"
  );

  const pendingOrders = filteredOrders.filter(
    (order) => order.order_status === "pending"
  );

  const cancelledOrders = filteredOrders.filter(
    (order) =>
      order.order_status === "cancelled" ||
      order.order_status === "canceled"
  );

  const collectedRevenue = paidOrders.reduce(
    (total, order) => total + Number(order.total_amount || 0),
    0
  );

  const totalOrderValue = filteredOrders.reduce(
    (total, order) => total + Number(order.total_amount || 0),
    0
  );

  const averageOrderValue =
    filteredOrders.length > 0
      ? totalOrderValue / filteredOrders.length
      : 0;

  const cashRevenue = paidOrders
    .filter((order) => order.payment_method?.toLowerCase() === "cash")
    .reduce(
      (total, order) => total + Number(order.total_amount || 0),
      0
    );

  const gcashRevenue = paidOrders
    .filter((order) => order.payment_method?.toLowerCase() === "gcash")
    .reduce(
      (total, order) => total + Number(order.total_amount || 0),
      0
    );

  const productSales = useMemo(() => {
    const products: Record<string, { quantity: number; revenue: number }> = {};

    filteredOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const name = item.product_name || item.name || "Unknown Product";
        const quantity = Number(item.quantity || 0);
        const itemRevenue =
          Number(item.subtotal ?? (
            Number(item.product_price ?? item.price ?? 0) * quantity
          ));

        if (!products[name]) {
          products[name] = { quantity: 0, revenue: 0 };
        }

        products[name].quantity += quantity;

        // Count product revenue only for orders marked as paid.
        if (order.payment_status === "paid") {
          products[name].revenue += itemRevenue;
        }
      });
    });

    return Object.entries(products)
      .map(([name, values]) => ({ name, ...values }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [filteredOrders]);

  const dailySales = useMemo(() => {
    const days: Record<string, number> = {};

    paidOrders.forEach((order) => {
      if (!order.created_at) return;

      const date = new Date(order.created_at);

      if (Number.isNaN(date.getTime())) return;

      const key = date.toLocaleDateString("en-CA");
      days[key] = (days[key] || 0) + Number(order.total_amount || 0);
    });

    return Object.entries(days)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, amount]) => ({
        date,
        amount,
        label: formatShortDate(date),
      }));
  }, [paidOrders]);

  const maxDailySales = Math.max(
    ...dailySales.map((day) => day.amount),
    1
  );

  const searchedProducts = productSales.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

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
              M&T Cafe / Administration / Reports
            </p>

            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mt-1">
              Sales Reports & Analytics
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Monitor cafe sales, orders, products, and payments.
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

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* FILTERS */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
          <div>
            <h2 className="font-black text-gray-900">
              Performance Overview
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {filteredOrders.length} order(s) in selected period
            </p>
          </div>

          <select
            value={dateFilter}
            onChange={(event) =>
              setDateFilter(event.target.value as DateFilter)
            }
            className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-black"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="all">All Time</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500">
            <RefreshCw size={26} className="animate-spin mx-auto mb-3" />
            Loading sales reports...
          </div>
        ) : (
          <>
            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">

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
                  Paid orders only
                </p>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">Total Orders</p>
                  <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                    <ShoppingBag size={20} />
                  </div>
                </div>
                <h2 className="text-2xl font-black mt-4">
                  {filteredOrders.length}
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Orders in selected period
                </p>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">Completed Orders</p>
                  <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
                    <CheckCircle size={20} />
                  </div>
                </div>
                <h2 className="text-2xl font-black mt-4">
                  {completedOrders.length}
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Successfully completed
                </p>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">Average Order Value</p>
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <ChartColumn size={20} />
                  </div>
                </div>
                <h2 className="text-2xl font-black mt-4">
                  {money(averageOrderValue)}
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Average value per order
                </p>
              </div>

            </div>

            {/* ORDER STATUS */}
            <section className="bg-white border border-gray-200 rounded-2xl p-5 md:p-6 mb-8">
              <h2 className="text-lg font-black text-gray-900 mb-5">
                Order Summary
              </h2>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                <div className="rounded-xl bg-gray-50 p-4">
                  <ShoppingBag size={20} className="text-gray-500 mb-3" />
                  <p className="text-2xl font-black">{filteredOrders.length}</p>
                  <p className="text-sm text-gray-500">All Orders</p>
                </div>

                <div className="rounded-xl bg-yellow-50 p-4">
                  <Clock size={20} className="text-yellow-700 mb-3" />
                  <p className="text-2xl font-black">{pendingOrders.length}</p>
                  <p className="text-sm text-gray-500">Pending</p>
                </div>

                <div className="rounded-xl bg-green-50 p-4">
                  <CheckCircle size={20} className="text-green-700 mb-3" />
                  <p className="text-2xl font-black">{completedOrders.length}</p>
                  <p className="text-sm text-gray-500">Completed</p>
                </div>

                <div className="rounded-xl bg-red-50 p-4">
                  <XCircle size={20} className="text-red-700 mb-3" />
                  <p className="text-2xl font-black">{cancelledOrders.length}</p>
                  <p className="text-sm text-gray-500">Cancelled</p>
                </div>

              </div>
            </section>

            {/* DAILY SALES AND PAYMENT SUMMARY */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">

              <section className="bg-white border border-gray-200 rounded-2xl p-5 md:p-6">
                <h2 className="text-lg font-black text-gray-900">
                  Daily Sales
                </h2>
                <p className="text-sm text-gray-500 mt-1 mb-6">
                  Revenue from paid orders, up to the latest seven sales dates
                </p>

                {dailySales.length === 0 ? (
                  <div className="py-12 text-center text-sm text-gray-400">
                    No paid sales found for this period.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {dailySales.map((day) => (
                      <div key={day.date}>
                        <div className="flex justify-between gap-3 text-sm mb-2">
                          <span className="font-semibold text-gray-700">
                            {day.label}
                          </span>
                          <span className="font-bold text-gray-900">
                            {money(day.amount)}
                          </span>
                        </div>

                        <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-black"
                            style={{
                              width: `${(day.amount / maxDailySales) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-gray-200 rounded-2xl p-5 md:p-6">
                <h2 className="text-lg font-black text-gray-900">
                  Payment Summary
                </h2>
                <p className="text-sm text-gray-500 mt-1 mb-6">
                  Collected revenue by payment method
                </p>

                <div className="space-y-5">

                  <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-gray-50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center">
                        <Wallet size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">Cash</p>
                        <p className="text-xs text-gray-500">Paid cash orders</p>
                      </div>
                    </div>
                    <p className="font-black text-gray-900">
                      {money(cashRevenue)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-gray-50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center">
                        <CreditCard size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">GCash</p>
                        <p className="text-xs text-gray-500">Paid GCash orders</p>
                      </div>
                    </div>
                    <p className="font-black text-gray-900">
                      {money(gcashRevenue)}
                    </p>
                  </div>

                  <div className="border-t border-gray-100 pt-4 flex justify-between gap-4">
                    <span className="text-sm font-semibold text-gray-500">
                      Total Collected
                    </span>
                    <span className="font-black text-gray-900">
                      {money(cashRevenue + gcashRevenue)}
                    </span>
                  </div>

                </div>
              </section>

            </div>

            {/* TOP PRODUCTS */}
            <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden mb-8">

              <div className="p-5 md:p-6 border-b border-gray-200">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-black text-gray-900">
                      Best-Selling Products
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Ranked by quantity ordered
                    </p>
                  </div>

                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search products..."
                      className="w-full sm:w-56 pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-black"
                    />
                  </div>
                </div>
              </div>

              {searchedProducts.length === 0 ? (
                <div className="p-10 text-center">
                  <Coffee size={34} className="mx-auto text-gray-300 mb-3" />
                  <p className="font-bold text-gray-800">
                    No product sales found
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Product information will appear when orders contain items.
                  </p>
                </div>
              ) : (
                <>
                {/* PHONE: PRODUCT LIST */}
                <div className="md:hidden divide-y divide-gray-100">
                  {searchedProducts.map((product, index) => (
                    <div
                      key={product.name}
                      className="p-4 flex items-center gap-3"
                    >
                      <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm font-bold shrink-0">
                        {index + 1}
                      </span>

                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-800 truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {product.quantity} sold
                        </p>
                      </div>

                      <p className="font-black text-gray-900 shrink-0">
                        {money(product.revenue)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* COMPUTER: TABLE */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                      <tr>
                        <th className="px-6 py-4">Product</th>
                        <th className="px-6 py-4">Quantity Sold</th>
                        <th className="px-6 py-4">Paid Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {searchedProducts.map((product, index) => (
                        <tr key={product.name}>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm font-bold">
                                {index + 1}
                              </span>
                              <span className="font-semibold text-gray-800">
                                {product.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-bold text-gray-900">
                            {product.quantity}
                          </td>
                          <td className="px-6 py-4 font-bold text-gray-900">
                            {money(product.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}

            </section>

            <p className="text-center text-xs text-gray-400 mt-10">
              © 2026 M&T Cafe. Sales Reports & Analytics.
            </p>
          </>
        )}
      </main>
    </AdminShell>
  );
}
