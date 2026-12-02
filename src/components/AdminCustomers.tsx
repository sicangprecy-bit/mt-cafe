
import { useEffect, useMemo, useState } from "react";
import { useDialog } from "./ConfirmDialog";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Search,
  Users,
  UserCheck,
  UserX,
  RefreshCw,
  Mail,
  Phone,
  CalendarDays,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import AdminShell from "./AdminShell";
import { API_ORIGIN } from "../config";

const API_URL = `${API_ORIGIN}/api`;

type Customer = {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  account_status: string;
  auth_provider: string | null;
  created_at: string | null;
};

export default function AdminCustomers() {
  const { confirm, dialog } = useDialog();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = () => sessionStorage.getItem("mtCafeToken");

  const loadCustomers = async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`${API_URL}/staff/customers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load customers.");
      }

      setCustomers(data.customers || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        !keyword ||
        customer.full_name.toLowerCase().includes(keyword) ||
        customer.email.toLowerCase().includes(keyword) ||
        String(customer.phone || "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "all" ||
        customer.account_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  const activeCount = customers.filter(
    (customer) => customer.account_status === "active"
  ).length;

  const inactiveCount = customers.filter(
    (customer) => customer.account_status !== "active"
  ).length;

  const updateCustomerStatus = async (
    customer: Customer,
    newStatus: "active" | "inactive"
  ) => {
    const action = newStatus === "active" ? "activate" : "deactivate";

    const confirmed = await confirm({
      title: `${action.charAt(0).toUpperCase()}${action.slice(1)} this account?`,
      message: `${customer.full_name}'s account will be ${
        newStatus === "active" ? "activated" : "deactivated"
      }.`,
      confirmLabel: `Yes, ${action}`,
      tone: newStatus === "active" ? "success" : "warning",
    });

    if (!confirmed) return;

    setUpdatingId(customer.id);
    setError("");
    setSuccess("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/staff/customers/${customer.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ accountStatus: newStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update customer account.");
      }

      setCustomers((previous) =>
        previous.map((item) =>
          item.id === customer.id
            ? { ...item, account_status: newStatus }
            : item
        )
      );

      setSuccess(
        `${customer.full_name}'s account has been ${newStatus === "active" ? "activated" : "deactivated"}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update customer account."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <AdminShell>
      <header className="admin-hero">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-black mb-3 admin-back"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-2xl md:text-3xl font-black text-gray-900">
              Customer Management
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              View and manage registered M&T Cafe customers.
            </p>
          </div>

          <button
            onClick={loadCustomers}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 bg-black text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 md:p-9">
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Total Customers</p>
              <Users className="text-gray-500" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{customers.length}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Active Accounts</p>
              <UserCheck className="text-green-600" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{activeCount}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Inactive Accounts</p>
              <UserX className="text-red-500" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{inactiveCount}</p>
          </div>
        </div>

        <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <div className="p-5 md:p-6 border-b border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="font-bold text-lg">Registered Customers</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {filteredCustomers.length} customer
                  {filteredCustomers.length === 1 ? "" : "s"} found
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, email, phone..."
                    className="w-full sm:w-72 pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-black"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-black bg-white"
                >
                  <option value="all">All Accounts</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-gray-500">
              <RefreshCw size={25} className="animate-spin mx-auto mb-3" />
              Loading customers...
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="py-16 text-center">
              <Users size={35} className="mx-auto text-gray-300 mb-3" />
              <h3 className="font-bold text-gray-800">No customers found</h3>
              <p className="text-sm text-gray-500 mt-1">
                Try changing your search or account filter.
              </p>
            </div>
          ) : (
            <>
            {/* PHONE: CUSTOMER CARDS */}
            <div className="md:hidden divide-y divide-gray-100">
              {filteredCustomers.map((customer) => {
                const isActive = customer.account_status === "active";
                const isUpdating = updatingId === customer.id;

                return (
                  <div key={customer.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-700 shrink-0">
                          {customer.full_name.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {customer.full_name}
                          </p>
                          <p className="text-xs text-gray-400">
                            Customer ID: {customer.id}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 inline-flex px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                          isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {customer.account_status}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-sm text-gray-600">
                      <p className="flex items-center gap-2 break-all">
                        <Mail size={14} className="text-gray-400 shrink-0" />
                        {customer.email}
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone size={14} className="text-gray-400 shrink-0" />
                        {customer.phone || "No phone number"}
                      </p>
                      <p className="flex items-center gap-2 capitalize">
                        {customer.auth_provider === "google" ? (
                          <ShieldCheck size={14} className="text-gray-400 shrink-0" />
                        ) : (
                          <Mail size={14} className="text-gray-400 shrink-0" />
                        )}
                        {customer.auth_provider || "Local"} sign-in
                      </p>
                      <p className="flex items-center gap-2">
                        <CalendarDays size={14} className="text-gray-400 shrink-0" />
                        Joined {formatDate(customer.created_at)}
                      </p>
                    </div>

                    <button
                      onClick={() =>
                        updateCustomerStatus(
                          customer,
                          isActive ? "inactive" : "active"
                        )
                      }
                      disabled={isUpdating}
                      className={`w-full py-3 rounded-xl text-sm font-bold disabled:opacity-50 ${
                        isActive
                          ? "bg-red-50 text-red-600"
                          : "bg-green-50 text-green-700"
                      }`}
                    >
                      {isUpdating
                        ? "Updating..."
                        : isActive
                          ? "Deactivate"
                          : "Activate"}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* COMPUTER: TABLE */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Contact</th>
                    <th className="px-6 py-4">Sign-in Method</th>
                    <th className="px-6 py-4">Date Registered</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredCustomers.map((customer) => {
                    const isActive = customer.account_status === "active";
                    const isUpdating = updatingId === customer.id;

                    return (
                      <tr key={customer.id} className="hover:bg-gray-50">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-700 shrink-0">
                              {customer.full_name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {customer.full_name}
                              </p>
                              <p className="text-xs text-gray-400">
                                Customer ID: {customer.id}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5">
                          <p className="flex items-center gap-2 text-sm text-gray-700">
                            <Mail size={14} className="text-gray-400" />
                            {customer.email}
                          </p>
                          <p className="flex items-center gap-2 text-xs text-gray-500 mt-2">
                            <Phone size={13} className="text-gray-400" />
                            {customer.phone || "No phone number"}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <span className="inline-flex items-center gap-2 text-sm capitalize text-gray-700">
                            {customer.auth_provider === "google" ? (
                              <ShieldCheck size={15} />
                            ) : (
                              <Mail size={15} />
                            )}
                            {customer.auth_provider || "Local"}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span className="flex items-center gap-2 text-sm text-gray-600">
                            <CalendarDays size={15} className="text-gray-400" />
                            {formatDate(customer.created_at)}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                              isActive
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {customer.account_status}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-right">
                          <button
                            onClick={() =>
                              updateCustomerStatus(
                                customer,
                                isActive ? "inactive" : "active"
                              )
                            }
                            disabled={isUpdating}
                            className={`px-4 py-2 rounded-lg text-xs font-bold disabled:opacity-50 ${
                              isActive
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-green-50 text-green-700 hover:bg-green-100"
                            }`}
                          >
                            {isUpdating
                              ? "Updating..."
                              : isActive
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>

        <p className="text-center text-xs text-gray-400 mt-8">
          © 2026 M&T Cafe. Customer Management.
        </p>
      </main>
      {dialog}
    </AdminShell>
  );
}
