
import { useEffect, useState } from "react";
import { useDialog } from "./ConfirmDialog";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Loader2,
  Trash2,
  Camera,
  CalendarDays,
  Users,
  ExternalLink,
  Search,
} from "lucide-react";
import AdminShell from "./AdminShell";
import { API_ORIGIN } from "../config";

const API_URL = API_ORIGIN;

const getPhotoUrl = (url?: string | null) => {
  if (!url) return "";

  const cleanUrl = url.trim();

  // Cloudinary or other absolute image URL
  if (/^https?:\/\//i.test(cleanUrl)) {
    return cleanUrl;
  }

  // Legacy relative backend upload URL
  return `${API_ORIGIN.replace(/\/+$/, "")}/${cleanUrl.replace(/^\/+/, "")}`;
};

type WallPhoto = {
  id: number;
  userId: number;
  imageUrl: string;
  caption: string;
  ownerName: string;
  createdAt: string;
};

export default function AdminPhotos() {
  const { confirm, dialog } = useDialog();

  const [photos, setPhotos] = useState<WallPhoto[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPhotos = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/photos`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load photos.");
      }

      setPhotos(
        (data.photos || []).map((photo: WallPhoto) => ({
          ...photo,
          imageUrl: photo.imageUrl || "",
          ownerName: photo.ownerName || "Unknown customer",
          caption: photo.caption || "",
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load photos."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPhotos();
  }, []);

  const removePhoto = async (photo: WallPhoto) => {
    const confirmed = await confirm({
      title: "Remove this photo?",
      message: `The photo by ${photo.ownerName} will be taken off the Memory Wall.`,
      confirmLabel: "Yes, remove",
      tone: "danger",
    });

    if (!confirmed) return;

    setDeletingId(photo.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/api/photos/${photo.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("mtCafeToken") || ""}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to remove this photo.");
      }

      setPhotos((previous) =>
        previous.filter((p) => p.id !== photo.id)
      );

      setMessage("Photo removed from the Memory Wall.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove this photo."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const term = search.trim().toLowerCase();

  const filtered = photos.filter(
    (photo) =>
      !term ||
      photo.ownerName.toLowerCase().includes(term) ||
      photo.caption.toLowerCase().includes(term)
  );

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const thisWeek = photos.filter(
    (photo) => new Date(photo.createdAt).getTime() >= weekAgo
  ).length;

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
              Photo Wall Moderation
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Review customer photos and remove any that don't belong.
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              to="/memories"
              className="inline-flex items-center justify-center gap-2 border border-gray-200 bg-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-gray-50"
            >
              <ExternalLink size={16} />
              View Wall
            </Link>

            <button
              onClick={loadPhotos}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 bg-black text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 md:p-9">
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Photos on the Wall</p>
              <Camera className="text-gray-500" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{photos.length}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Customers Posting</p>
              <Users className="text-green-600" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">
              {new Set(photos.map((p) => p.userId)).size}
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Posted This Week</p>
              <CalendarDays className="text-gray-500" size={21} />
            </div>
            <p className="text-3xl font-black mt-3">{thisWeek}</p>
          </div>
        </div>

        <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <div className="p-5 md:p-6 border-b border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="font-bold text-lg">Memory Wall Photos</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {filtered.length} photo{filtered.length === 1 ? "" : "s"} found
                </p>
              </div>

              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customer name or caption..."
                  className="w-full md:w-72 pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-black"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-gray-500">
              <RefreshCw size={25} className="animate-spin mx-auto mb-3" />
              Loading photos...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <Camera size={35} className="mx-auto text-gray-300 mb-3" />
              <h3 className="font-bold text-gray-800">No photos found</h3>
              <p className="text-sm text-gray-500 mt-1">
                Photos customers post will show up here.
              </p>
            </div>
          ) : (
            <div className="p-5 md:p-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-5">
              {filtered.map((photo) => (
                <div
                  key={photo.id}
                  className="bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[46/62] bg-gray-100 relative">
                    {photo.imageUrl ? (
                      <img
                        src={getPhotoUrl(photo.imageUrl)}
                        alt={photo.caption || "Customer photo"}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          const fallback =
                            e.currentTarget.nextElementSibling as HTMLElement | null;
                          if (fallback) fallback.style.display = "flex";
                        }}
                      />
                    ) : null}

                    <div
                      className="absolute inset-0 items-center justify-center flex-col text-gray-400 text-sm"
                      style={{ display: "none" }}
                    >
                      <Camera size={30} className="mb-2" />
                      Image unavailable
                    </div>
                  </div>

                  <div className="p-3 flex-1 flex flex-col">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {photo.caption || "No caption"}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                      by {photo.ownerName} (ID {photo.userId})
                    </p>

                    <p className="text-xs text-gray-400 mt-0.5">
                      {photo.createdAt
                        ? new Date(photo.createdAt).toLocaleDateString("en-PH", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Date unavailable"}
                    </p>

                    <button
                      onClick={() => removePhoto(photo)}
                      disabled={deletingId === photo.id}
                      className="mt-3 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-60"
                    >
                      {deletingId === photo.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {dialog}
    </AdminShell>
  );
}
