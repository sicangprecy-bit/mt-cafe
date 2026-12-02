import { useEffect, useState } from "react";
import { useDialog } from "./ConfirmDialog";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Loader2,
  Trash2,
  Mail,
  MailOpen,
  Inbox,
  Search,
  X,
} from "lucide-react";
import AdminShell from "./AdminShell";
import { API_ORIGIN } from "../config";

const API_URL = `${API_ORIGIN}/api`;

type ContactMessage = {
  id: number;
  userId: number | null;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type Filter = "all" | "unread" | "read";

export default function AdminMessages() {
  const { confirm, dialog } = useDialog();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("mtCafeToken") || ""}`,
    "Content-Type": "application/json",
  });

  const loadMessages = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/staff/contact-messages`, {
        headers: getHeaders(),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load messages.");
      }

      setMessages(data.messages || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load messages.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMessages();
  }, []);

  const setRead = async (item: ContactMessage, isRead: boolean) => {
    setBusyId(item.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/staff/contact-messages/${item.id}/read`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify({ isRead }),
        }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update message.");
      }

      setMessages((previous) =>
        previous.map((m) => (m.id === item.id ? { ...m, isRead } : m))
      );
      setSelected((current) =>
        current && current.id === item.id ? { ...current, isRead } : current
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update message.");
    } finally {
      setBusyId(null);
    }
  };

  const openMessage = (item: ContactMessage) => {
    setSelected(item);
    if (!item.isRead) void setRead(item, true);
  };

  const removeMessage = async (item: ContactMessage) => {
    const confirmed = await confirm({
      title: "Delete this message?",
      message: `The message from ${item.name} will be removed. This cannot be undone.`,
      confirmLabel: "Yes, delete",
      tone: "danger",
    });
    if (!confirmed) return;

    setBusyId(item.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/staff/contact-messages/${item.id}`,
        { method: "DELETE", headers: getHeaders() }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete message.");
      }

      setMessages((previous) => previous.filter((m) => m.id !== item.id));
      setSelected((current) => (current?.id === item.id ? null : current));
      setNotice("Message deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete message.");
    } finally {
      setBusyId(null);
    }
  };

  const term = search.trim().toLowerCase();
  const unreadCount = messages.filter((m) => !m.isRead).length;
  const readCount = messages.length - unreadCount;

  const filtered = messages.filter((m) => {
    if (filter === "unread" && m.isRead) return false;
    if (filter === "read" && !m.isRead) return false;

    return (
      !term ||
      m.name.toLowerCase().includes(term) ||
      m.email.toLowerCase().includes(term) ||
      m.message.toLowerCase().includes(term)
    );
  });

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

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
              Customer Messages
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Read and manage messages sent from the Contact page.
            </p>
          </div>

          <button
            onClick={loadMessages}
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

        {notice && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Total Messages</p>
              <Inbox className="text-gray-500" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{messages.length}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Unread</p>
              <Mail className="text-red-500" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{unreadCount}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Read</p>
              <MailOpen className="text-green-600" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{readCount}</p>
          </div>
        </div>

        <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <div className="p-5 md:p-6 border-b border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="font-bold text-lg">Inbox</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {filtered.length} message{filtered.length === 1 ? "" : "s"}{" "}
                  found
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
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, email, message..."
                    className="w-full sm:w-72 pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-black"
                  />
                </div>

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as Filter)}
                  className="px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-black bg-white"
                >
                  <option value="all">All Messages</option>
                  <option value="unread">Unread</option>
                  <option value="read">Read</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-gray-500">
              <RefreshCw size={25} className="animate-spin mx-auto mb-3" />
              Loading messages...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <Mail size={35} className="mx-auto text-gray-300 mb-3" />
              <h3 className="font-bold text-gray-800">No messages found</h3>
              <p className="text-sm text-gray-500 mt-1">
                Messages from the Contact page will show up here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4"
                >
                  <button
                    onClick={() => openMessage(item)}
                    className="flex-1 min-w-0 flex items-start gap-3 text-left"
                  >
                    <div className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-700 shrink-0">
                      {item.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-gray-900 truncate">
                          {item.name}
                        </h3>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            item.isRead
                              ? "bg-gray-100 text-gray-600"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {item.isRead ? "Read" : "Unread"}
                        </span>

                        <span className="text-xs text-gray-400">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>

                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {item.email}
                        {item.userId
                          ? ` (customer ID ${item.userId})`
                          : " (guest)"}
                      </p>

                      <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                        {item.message}
                      </p>
                    </div>
                  </button>

                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => setRead(item, !item.isRead)}
                      disabled={busyId === item.id}
                      className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-bold hover:bg-gray-50 disabled:opacity-60"
                    >
                      {item.isRead ? (
                        <Mail size={15} />
                      ) : (
                        <MailOpen size={15} />
                      )}
                      <span className="hidden sm:inline">
                        {item.isRead ? "Mark unread" : "Mark read"}
                      </span>
                    </button>

                    <button
                      onClick={() => removeMessage(item)}
                      disabled={busyId === item.id}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-60"
                    >
                      {busyId === item.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/50 p-3 md:p-6 flex items-center justify-center"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-200 p-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-black break-words">
                  {selected.name}
                </h2>
                <p className="text-xs text-gray-500 mt-1 break-all">
                  {selected.email}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {formatDate(selected.createdAt)}
                </p>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">
                {selected.message}
              </p>

              <div className="flex flex-col-reverse sm:flex-row gap-3">
                <button
                  onClick={() => removeMessage(selected)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl py-3 font-bold bg-red-50 text-red-600 hover:bg-red-100"
                >
                  <Trash2 size={16} />
                  Delete
                </button>

                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(
                    "Re: your message to M&T Cafe"
                  )}`}
                  className="flex-1 flex items-center justify-center gap-2 bg-black text-white rounded-xl py-3 font-bold hover:bg-gray-800"
                >
                  <Mail size={16} />
                  Reply by email
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
      {dialog}
    </AdminShell>
  );
}
