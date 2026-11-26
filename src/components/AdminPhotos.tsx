import { useEffect, useState } from "react";
import { useDialog } from "./ConfirmDialog";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Trash2,
  Camera,
  ExternalLink,
  Search,
} from "lucide-react";

const API_URL = "http://localhost:5000";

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

      setPhotos(data.photos || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load photos.");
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

      setPhotos((previous) => previous.filter((p) => p.id !== photo.id));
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

  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      <header className="bg-white border-b border-gray-200 px-5 md:px-9 py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-black mb-3"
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

          <Link
            to="/memories"
            className="flex items-center gap-2 border border-gray-200 bg-white px-4 py-3 rounded-xl text-sm font-bold hover:bg-gray-50 transition"
          >
            <ExternalLink size={17} />
            <span className="hidden sm:inline">View Wall</span>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 md:p-9">
        {error && (
          <div className="mb-5 p-4 rounded-xl bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 p-4 rounded-xl bg-green-50 text-green-700 text-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Photos on the Wall</p>
            <h2 className="text-3xl font-black mt-2">{photos.length}</h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Customers Posting</p>
            <h2 className="text-3xl font-black mt-2">
              {new Set(photos.map((p) => p.userId)).size}
            </h2>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer name or caption..."
              className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 outline-none focus:border-black"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
            <Camera size={40} className="mx-auto text-gray-300 mb-4" />
            <h3 className="font-bold text-lg">No photos found</h3>
            <p className="text-sm text-gray-500 mt-2">
              Photos customers post will show up here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-5">
            {filtered.map((photo) => (
              <div
                key={photo.id}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[46/62] bg-gray-100">
                  <img
                    src={`${API_URL}${photo.imageUrl}`}
                    alt={photo.caption || "Customer photo"}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>

                <div className="p-3 flex-1 flex flex-col">
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {photo.caption || "No caption"}
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    by {photo.ownerName} (ID {photo.userId})
                  </p>

                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(photo.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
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
      </main>
      {dialog}
    </div>
  );
}
