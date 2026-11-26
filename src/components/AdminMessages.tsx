import { useEffect, useState } from "react";
import { useDialog } from "./ConfirmDialog";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Trash2,
  Mail,
  MailOpen,
  Search,
  X,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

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
    new Date(value).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      <header className="bg-white border-b border-gray-200 px-5 md:px-9 py-5">
        <div className="max-w-7xl mx-auto">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-black mb-3"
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
      </header>

      <main className="max-w-7xl mx-auto p-5 md:p-9">
        {error && (
          <div className="mb-5 p-4 rounded-xl bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-5 p-4 rounded-xl bg-green-50 text-green-700 text-sm">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Total Messages</p>
            <h2 className="text-3xl font-black mt-2">{messages.length}</h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Unread</p>
            <h2 className="text-3xl font-black mt-2">{unreadCount}</h2>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or message..."
              className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div className="flex gap-2">
            {(["all", "unread", "read"] as Filter[]).map((option) => (
              <button
                key={option}
                onClick={() => setFilter(option)}
                className={`px-4 py-3 rounded-xl text-sm font-bold capitalize border transition ${
                  filter === option
                    ? "bg-black text-white border-black"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
            <Mail size={40} className="mx-auto text-gray-300 mb-4" />
            <h3 className="font-bold text-lg">No messages found</h3>
            <p className="text-sm text-gray-500 mt-2">
              Messages from the Contact page will show up here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className={`bg-white border rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4 ${
                  item.isRead ? "border-gray-200" : "border-black"
                }`}
              >
                <button
                  onClick={() => openMessage(item)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="flex items-center gap-2">
                    {!item.isRead && (
                      <span className="w-2.5 h-2.5 rounded-full bg-black shrink-0" />
                    )}
                    <h3 className="font-bold text-gray-900 truncate">
                      {item.name}
                    </h3>
                    <span className="text-xs text-gray-400 shrink-0">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>

                  <p className="text-xs text-gray-500 mt-0.5 truncate">
                    {item.email}
                    {item.userId ? ` (customer ID ${item.userId})` : " (guest)"}
                  </p>

                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                    {item.message}
                  </p>
                </button>

                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => setRead(item, !item.isRead)}
                    disabled={busyId === item.id}
                    className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-bold hover:bg-gray-50 disabled:opacity-60"
                  >
                    {item.isRead ? <Mail size={15} /> : <MailOpen size={15} />}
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
    </div>
  );
}
