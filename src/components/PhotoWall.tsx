import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import { Camera, X, Loader2, Trash2, ImagePlus } from "lucide-react";
import { API_ORIGIN } from "../config";

// ==========================================
// TYPES + CONFIG
// ==========================================

interface WallPhoto {
  id: number;
  userId: number;
  imageUrl: string;
  caption: string;
  ownerName: string;
  createdAt: string;
  isNew?: boolean;
}

interface StoredUser {
  id?: number;
  role?: string;
}


const API_URL = `${API_ORIGIN}/api`;

const getPhotoUrl = (url: string) => {
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
};


// Instax Mini photo area is 46 x 62 mm
const PHOTO_RATIO = 46 / 62;
const OUT_WIDTH = 640;
const OUT_HEIGHT = Math.round(OUT_WIDTH / PHOTO_RATIO);

const HAND = { fontFamily: "'Caveat', 'Segoe Script', cursive" };

// Washi tape patterns
const TAPES = [
  "repeating-linear-gradient(45deg,#f7b6c6 0 6px,#fde0e8 6px 12px)",
  "repeating-linear-gradient(90deg,#a9dfc9 0 7px,#d6f2e6 7px 14px)",
  "radial-gradient(circle,#fff 1.6px,transparent 2px) 0 0/10px 10px,#f9d56e",
  "repeating-linear-gradient(135deg,#a9c9f2 0 6px,#d7e6fa 6px 12px)",
  "repeating-linear-gradient(0deg,#cdb7f0 0 5px,#e8dcfa 5px 10px)",
];

const TAPE_CLIP =
  "polygon(0% 0%,100% 0%,96% 25%,100% 50%,96% 75%,100% 100%,0% 100%,4% 75%,0% 50%,4% 25%)";

const tiltFor = (id: number) => ((id * 47) % 13) - 6;
const tapeTiltFor = (id: number) => ((id * 29) % 9) - 4;

// Scrapbook scatter: every photo gets its own size, tilt and nudge, worked
// out from its id so the wall looks the same on every visit.
const SIZES = [0.85, 1, 1.12, 0.92, 1.25, 1.05];
const scaleFor = (id: number) => SIZES[(id * 5) % SIZES.length];
const boardTiltFor = (id: number) => ((id * 47) % 29) - 14; // -14 to 14 degrees
const layerFor = (id: number) => 1 + ((id * 7) % 5);

const nudgeFor = (id: number) => ({
  top: ((id * 31) % 44) - 16, // up or down a little
  bottom: -((id * 13) % 16), // pull the next row up so photos overlap
  side: -(((id * 17) % 11) + 2), // pull neighbours together so photos overlap
});

// ==========================================
// HELPERS
// ==========================================

function getStoredUser(): StoredUser | null {
  try {
    const saved = sessionStorage.getItem("mtCafeUser");
    return saved ? (JSON.parse(saved) as StoredUser) : null;
  } catch {
    return null;
  }
}

// Crop to the instax photo shape and shrink so uploads stay small
function cropToInstax(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Unable to read that photo."));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("That file is not a valid image."));

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = OUT_WIDTH;
        canvas.height = OUT_HEIGHT;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Unable to process that photo."));
          return;
        }

        const sourceRatio = img.width / img.height;
        let sw = img.width;
        let sh = img.height;

        if (sourceRatio > PHOTO_RATIO) {
          sw = img.height * PHOTO_RATIO;
        } else {
          sh = img.width / PHOTO_RATIO;
        }

        const sx = (img.width - sw) / 2;
        const sy = (img.height - sh) / 2;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, OUT_WIDTH, OUT_HEIGHT);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, OUT_WIDTH, OUT_HEIGHT);

        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };

      img.src = reader.result as string;
    };

    reader.readAsDataURL(file);
  });
}

async function readJson(response: Response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      "The server returned an invalid response. Check that your backend is running."
    );
  }
}

// ==========================================
// WASHI TAPE
// ==========================================

function Tape({
  index,
  tilt,
  delay = 0,
  small = false,
}: {
  index: number;
  tilt: number;
  delay?: number;
  small?: boolean;
}) {
  return (
    <motion.div
      initial={{ scaleX: 0, opacity: 0 }}
      animate={{ scaleX: 1, opacity: 0.92 }}
      transition={{ delay, duration: 0.25 }}
      className={`pointer-events-none absolute left-1/2 z-10 ${
        small ? "-top-2 h-4 w-12 md:h-5 md:w-16" : "-top-3 h-6 w-20"
      }`}
      style={{
        x: "-50%",
        rotate: tilt,
        background: TAPES[index % TAPES.length],
        clipPath: TAPE_CLIP,
      }}
    />
  );
}

// ==========================================
// INSTAX MINI CARD
// ==========================================

function InstaxCard({
  src,
  caption,
  byline,
  develop = false,
  compact = false,
  className = "",
}: {
  src: string;
  caption?: string;
  byline?: string;
  develop?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative flex aspect-[54/86] flex-col rounded-[5px] bg-[#fffdf8] px-[7.4%] pt-[5.8%] shadow-[0_8px_22px_rgba(60,35,10,0.28)] ${className}`}
    >
      <div className="relative aspect-[46/62] w-full overflow-hidden bg-neutral-900">
        <motion.img
          src={src}
          alt={caption || "Customer photo"}
          draggable={false}
          className="h-full w-full select-none object-cover"
          initial={
            develop
              ? { filter: "brightness(0.15) saturate(0) blur(7px)" }
              : false
          }
          animate={{ filter: "brightness(1) saturate(1) blur(0px)" }}
          transition={{ duration: 4, delay: develop ? 0.9 : 0, ease: "easeOut" }}
        />
        {/* glossy edge like a real print */}
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_10px_rgba(0,0,0,0.35)]" />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center overflow-hidden px-1 text-center">
        <p
          className={`w-full truncate leading-none text-neutral-700 ${
            compact ? "text-[13px] md:text-[16px]" : "text-[22px]"
          }`}
          style={HAND}
        >
          {caption || "\u2740"}
        </p>
        {byline && (
          <p
            className={`mt-1 truncate uppercase tracking-widest text-neutral-400 ${
              compact ? "w-full text-[6px] md:text-[8px]" : "text-[10px]"
            }`}
          >
            {byline}
          </p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// UPLOAD MODAL
// ==========================================

function UploadModal({
  onClose,
  onUploaded,
}: {
  onClose: () => void;
  onUploaded: (photo: WallPhoto) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);

  // Phones and tablets: show the "take a photo" button.
  const [isTouch] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
  );

  const [preview, setPreview] = useState<string | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [caption, setCaption] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const useFile = async (file: File | undefined) => {
    if (!file) return;

    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError("That photo is too big. Please choose one under 15 MB.");
      return;
    }

    try {
      setPreview(await cropToInstax(file));
      setPreviewKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to use that photo.");
    }
  };

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    void useFile(file);
  };

  const onDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragOver(false);
    void useFile(e.dataTransfer.files?.[0]);
  };

  const submit = async () => {
    if (!preview) return;

    const token = sessionStorage.getItem("mtCafeToken");

    if (!token) {
      setError("Please sign in to post a photo.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/photos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ image: preview, caption: caption.trim() }),
      });

      const data = await readJson(response);

      if (!response.ok || !data.success || !data.photo) {
        throw new Error(data.message || "Unable to post your photo.");
      }

      onUploaded({
        ...data.photo,
        imageUrl: getPhotoUrl(data.photo.imageUrl),
        isNew: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to post your photo.");
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <motion.div
        initial={{ y: 80, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 80, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#faf5ec] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-2 text-neutral-500 hover:bg-black/5"
        >
          <X size={20} />
        </button>

        <h2 className="text-center text-4xl text-neutral-800" style={HAND}>
          Snap a memory
        </h2>
        <p className="mt-1 text-center text-sm text-neutral-500">
          Your photo prints like an instax and gets taped to our wall.
        </p>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPick}
        />

        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={onPick}
        />

        {!preview ? (
          <>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={`mt-6 flex h-52 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed text-neutral-500 transition sm:h-64 ${
              dragOver
                ? "border-neutral-800 bg-white"
                : "border-neutral-300 bg-white/60 hover:bg-white"
            }`}
          >
            <ImagePlus size={40} />
            <span className="text-lg" style={HAND}>
              Tap to choose a photo
            </span>
            {!isTouch && <span className="text-xs">or drop it here</span>}
          </button>

          {isTouch && (
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-black py-4 font-bold text-white active:scale-[0.98]"
            >
              <Camera size={19} />
              Take a photo
            </button>
          )}
          </>
        ) : (
          <>
            {/* camera ejecting the print */}
            <div className="relative mx-auto mt-6 h-[350px] w-[220px] overflow-hidden">
              <div className="absolute inset-x-0 top-0 z-20 flex h-8 items-center justify-center gap-2 rounded-b-2xl bg-gradient-to-b from-neutral-800 to-neutral-700 shadow-md">
                <span className="h-2 w-2 rounded-full bg-neutral-500" />
                <span className="h-1.5 w-24 rounded-full bg-neutral-950" />
                <span className="h-2 w-2 rounded-full bg-red-400" />
              </div>

              <motion.div
                key={previewKey}
                initial={{ y: -330 }}
                animate={{ y: 26 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
                className="absolute left-[15px] w-[190px]"
              >
                <InstaxCard src={preview} caption={caption} develop />
              </motion.div>
            </div>

            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={40}
              placeholder="Write a little caption..."
              disabled={busy}
              className="mt-4 w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xl outline-none focus:border-neutral-800"
              style={HAND}
            />

            <p className="mt-2 text-center text-xs text-neutral-400">
              Photos are cropped to instax size.
            </p>
          </>
        )}

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-center text-sm text-red-600">
            {error}
          </p>
        )}

        {preview && (
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="flex-1 rounded-xl border border-neutral-300 py-3 font-bold text-neutral-700 hover:bg-white"
            >
              Retake
            </button>

            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="flex flex-[1.6] items-center justify-center gap-2 rounded-xl bg-black py-3 font-bold text-white hover:bg-neutral-800 disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Taping...
                </>
              ) : (
                "Tape it to the wall"
              )}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ==========================================
// LIGHTBOX
// ==========================================

function Lightbox({
  photo,
  canDelete,
  deleting,
  error,
  onClose,
  onDelete,
}: {
  photo: WallPhoto;
  canDelete: boolean;
  deleting: boolean;
  error: string;
  onClose: () => void;
  onDelete: () => void;
}) {
  const tilt = tiltFor(photo.id) / 2;
  const [confirming, setConfirming] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] overflow-y-auto bg-black/75"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 rounded-full bg-white/15 p-2.5 text-white backdrop-blur hover:bg-white/25"
      >
        <X size={22} />
      </button>

      <div className="flex min-h-full flex-col items-center justify-center gap-5 px-4 py-20">
        <motion.div
          initial={{ scale: 0.7, rotate: tilt + 10, opacity: 0 }}
          animate={{ scale: 1, rotate: tilt, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 18 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-[min(86vw,340px,calc((100svh_-_14rem)*0.628))]"
        >
          <Tape
            index={photo.id}
            tilt={tapeTiltFor(photo.id)}
            delay={0.2}
          />
          <InstaxCard
            src={photo.imageUrl}
            caption={photo.caption}
            byline={`by ${photo.ownerName}`}
          />
        </motion.div>

        <div
          className="flex w-full max-w-xs flex-col items-center gap-3 text-white"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-sm text-white/70">
            {new Date(photo.createdAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>

          {canDelete && !confirming && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex items-center gap-2 rounded-full bg-red-500/90 px-5 py-2.5 text-sm font-bold hover:bg-red-500"
            >
              <Trash2 size={15} />
              Remove
            </button>
          )}

          {canDelete && confirming && (
            <div className="w-full rounded-2xl bg-white p-4 text-center text-neutral-800 shadow-xl">
              <p className="text-sm font-bold">Remove this photo from the wall?</p>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={deleting}
                  className="flex-1 rounded-xl border border-neutral-200 py-2.5 text-sm font-bold hover:bg-neutral-50 disabled:opacity-60"
                >
                  Keep it
                </button>

                <button
                  type="button"
                  onClick={onDelete}
                  disabled={deleting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-2.5 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-60"
                >
                  {deleting ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  Yes, remove
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-red-500/20 px-4 py-2 text-center text-sm text-red-200">
              {error}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ==========================================
// PAGE
// ==========================================

export default function PhotoWall() {
  const [photos, setPhotos] = useState<WallPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showUpload, setShowUpload] = useState(false);
  const [selected, setSelected] = useState<WallPhoto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [zMap, setZMap] = useState<Record<number, number>>({});
  const zCounter = useRef(10);

  // Dragging and hover effects only make sense with a mouse.
  const [canDrag] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );

  const user = getStoredUser();
  const token = sessionStorage.getItem("mtCafeToken");
  const isCustomer = !!token && user?.role === "customer";
  const isSignedInStaff = !!token && !!user?.role && user.role !== "customer";

  // handwriting font
  useEffect(() => {
    if (document.getElementById("mt-caveat-font")) return;

    const link = document.createElement("link");
    link.id = "mt-caveat-font";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap";
    document.head.appendChild(link);
  }, []);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/photos`);
      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load the memory wall.");
      }

      setPhotos(
        (data.photos as WallPhoto[]).map((p) => ({
          ...p,
          imageUrl: getPhotoUrl(p.imageUrl),
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load the memory wall."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPhotos();
  }, [loadPhotos]);

  const closeSelected = () => {
    setSelected(null);
    setDeleteError("");
  };

  // close popups with Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSelected(null);
      setDeleteError("");
      setShowUpload(false);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // stop the page behind a popup from scrolling (phones)
  useEffect(() => {
    if (!showUpload && !selected) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
    };
  }, [showUpload, selected]);

  const bringToFront = (id: number) => {
    zCounter.current += 1;
    setZMap((prev) => ({ ...prev, [id]: zCounter.current }));
  };

  const handleUploaded = (photo: WallPhoto) => {
    setPhotos((prev) => [photo, ...prev]);
    setShowUpload(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async () => {
    if (!selected || !token) return;

    setDeleting(true);
    setDeleteError("");

    try {
      const response = await fetch(`${API_URL}/api/photos/${selected.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to remove this photo.");
      }

      setPhotos((prev) => prev.filter((p) => p.id !== selected.id));
      closeSelected();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Unable to remove this photo."
      );
    } finally {
      setDeleting(false);
    }
  };

  const signInToPost = () => {
    sessionStorage.removeItem("mtCafeAccess");
    window.location.href = "/";
  };

  const canDeleteSelected =
    !!selected &&
    !!user &&
    (selected.userId === user.id || user.role === "admin");

  return (
    <section className="min-h-screen bg-white px-3 pb-28 pt-24 sm:px-4 md:pb-24 md:pt-28">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="mb-8 text-center md:mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-400 md:text-sm">
            Customer Memories
          </p>

          <h1
            className="mt-2 text-5xl leading-none text-neutral-800 sm:text-6xl md:text-8xl"
            style={HAND}
          >
            Our Memory Wall
          </h1>

          <p className="mx-auto mt-3 max-w-lg px-2 text-sm text-neutral-500 md:text-base">
            Visited M&T Cafe? Snap a photo and tape it to our wall.{" "}
            <span className="hidden md:inline">
              Drag the photos around and tap one to take a closer look.
            </span>
            <span className="md:hidden">Tap a photo to take a closer look.</span>
          </p>

          <div className="mt-6 flex flex-col items-center gap-3 px-2">
            {isCustomer ? (
              <button
                type="button"
                onClick={() => setShowUpload(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-black px-7 py-4 font-bold text-white shadow-lg transition hover:scale-105 hover:bg-neutral-800 active:scale-95 sm:w-auto"
              >
                <Camera size={20} />
                Add your photo
              </button>
            ) : isSignedInStaff ? (
              <p className="text-sm text-neutral-500">
                Only customer accounts can post photos.
              </p>
            ) : (
              <button
                type="button"
                onClick={signInToPost}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-black px-7 py-4 font-bold text-white shadow-lg transition hover:scale-105 hover:bg-neutral-800 active:scale-95 sm:w-auto"
              >
                <Camera size={20} />
                Sign in to add your photo
              </button>
            )}
          </div>
        </div>

        {/* SCRAPBOOK BOARD */}
        <div
          className="relative min-h-[360px] overflow-hidden rounded-[1.5rem] border-[6px] border-[#a97c50] px-3 pb-10 pt-12 shadow-[inset_0_0_40px_rgba(70,40,10,0.35),0_14px_30px_rgba(60,35,10,0.25)] md:min-h-[520px] md:rounded-[2rem] md:border-[10px] md:p-12 md:shadow-[inset_0_0_50px_rgba(70,40,10,0.35),0_20px_40px_rgba(60,35,10,0.25)]"
          style={{
            backgroundColor: "#d3ad7c",
            backgroundImage:
              "radial-gradient(rgba(110,70,30,0.2) 1px, transparent 1.3px), radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1.3px)",
            backgroundSize: "22px 22px, 11px 11px",
            backgroundPosition: "0 0, 5px 7px",
          }}
        >
          {/* stickers */}
          <span className="pointer-events-none absolute left-3 top-2 -rotate-12 select-none text-2xl opacity-80 md:left-5 md:top-4 md:text-4xl">
            {"\u2615"}
          </span>
          <span className="pointer-events-none absolute right-4 top-3 rotate-12 select-none text-2xl opacity-80 md:right-8 md:top-6 md:text-4xl">
            {"\uD83E\uDDCB"}
          </span>
          <span className="pointer-events-none absolute bottom-2 left-5 rotate-6 select-none text-2xl opacity-70 md:bottom-5 md:left-10 md:text-3xl">
            {"\u2728"}
          </span>
          <span className="pointer-events-none absolute bottom-2 right-5 -rotate-6 select-none text-2xl opacity-70 md:bottom-6 md:right-10 md:text-3xl">
            {"\uD83C\uDF6A"}
          </span>

          {loading ? (
            <div className="relative z-10 flex flex-wrap items-start justify-center gap-3 [--pw:104px] md:gap-5 md:[--pw:136px]">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  style={{
                    width: `calc(var(--pw) * ${SIZES[i % SIZES.length]})`,
                    transform: `rotate(${((i * 7) % 13) - 6}deg)`,
                  }}
                  className="aspect-[54/86] animate-pulse rounded-[5px] bg-white/50"
                />
              ))}
            </div>
          ) : error ? (
            <div className="relative z-10 flex h-[300px] flex-col items-center justify-center gap-4 px-4 text-center md:h-[400px]">
              <p className="text-base text-[#5b3a1a] md:text-lg">{error}</p>
              <button
                type="button"
                onClick={loadPhotos}
                className="rounded-full bg-black px-6 py-3 font-bold text-white"
              >
                Try again
              </button>
            </div>
          ) : photos.length === 0 ? (
            <div className="relative z-10 flex h-[300px] flex-col items-center justify-center gap-3 px-4 text-center md:h-[400px]">
              <Camera size={46} className="text-[#7a5230]" />
              <p className="text-4xl text-[#5b3a1a]" style={HAND}>
                The wall is empty
              </p>
              <p className="text-sm text-[#7a5230] md:text-base">
                Be the first to tape a memory here.
              </p>
            </div>
          ) : (
            <div className="relative z-10 flex flex-wrap items-start justify-center gap-y-2 [--pw:104px] md:gap-y-4 md:[--pw:136px]">
              {photos.map((photo, index) => {
                const tilt = boardTiltFor(photo.id);
                const nudge = nudgeFor(photo.id);
                const delay = photo.isNew ? 0.1 : Math.min(index, 12) * 0.06;

                return (
                  <motion.div
                    key={photo.id}
                    drag={canDrag}
                    dragMomentum={false}
                    onDragStart={() => bringToFront(photo.id)}
                    onTap={() => setSelected(photo)}
                    initial={
                      photo.isNew
                        ? { opacity: 0, scale: 1.8, y: -260, rotate: tilt + 25 }
                        : { opacity: 0, scale: 1.1, y: -120, rotate: tilt + 10 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0, rotate: tilt }}
                    whileHover={
                      canDrag
                        ? { scale: 1.12, rotate: 0, zIndex: 60 }
                        : undefined
                    }
                    whileTap={canDrag ? undefined : { scale: 0.96 }}
                    whileDrag={{ scale: 1.15, rotate: 0, cursor: "grabbing" }}
                    transition={{
                      type: "spring",
                      stiffness: photo.isNew ? 140 : 120,
                      damping: photo.isNew ? 12 : 16,
                      delay,
                    }}
                    style={{
                      zIndex: zMap[photo.id] ?? layerFor(photo.id),
                      width: `calc(var(--pw) * ${scaleFor(photo.id)})`,
                      marginTop: nudge.top,
                      marginBottom: nudge.bottom,
                      marginLeft: nudge.side,
                      marginRight: nudge.side,
                    }}
                    className={`relative shrink-0 ${
                      canDrag ? "cursor-grab" : "cursor-pointer"
                    }`}
                  >
                    <Tape
                      index={photo.id}
                      tilt={tapeTiltFor(photo.id)}
                      delay={delay + 0.5}
                      small
                    />
                    <InstaxCard
                      src={photo.imageUrl}
                      caption={photo.caption}
                      byline={`by ${photo.ownerName}`}
                      develop={photo.isNew}
                      compact
                    />
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* PHONE: floating "add photo" button */}
      {isCustomer && !showUpload && !selected && (
        <button
          type="button"
          onClick={() => setShowUpload(true)}
          aria-label="Add your photo"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-black text-white shadow-2xl active:scale-95 md:hidden"
        >
          <Camera size={24} />
        </button>
      )}

      <AnimatePresence>
        {showUpload && (
          <UploadModal
            onClose={() => setShowUpload(false)}
            onUploaded={handleUploaded}
          />
        )}

        {selected && (
          <Lightbox
            photo={selected}
            canDelete={canDeleteSelected}
            deleting={deleting}
            error={deleteError}
            onClose={closeSelected}
            onDelete={handleDelete}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
