import { useEffect, useRef, useState } from "react";
import { MapPin, Phone, Loader2, Pencil, Save } from "lucide-react";
import { API_ORIGIN } from "../config";

// ==========================================
// SAVED DELIVERY DETAILS (phone + address)
// One place for the phone and address that Profile saves and Order
// fills in automatically.
// ==========================================

export type DeliveryInfo = {
  phone: string;
  building: string;
  street: string;
  barangay: string;
  landmark: string;
};

export const EMPTY_DELIVERY: DeliveryInfo = {
  phone: "",
  building: "",
  street: "",
  barangay: "",
  landmark: "",
};

// Building / unit, street and barangay are joined into the single
// address text your orders table already stores.
export const formatDeliveryAddress = (d: DeliveryInfo) => {
  const main = [d.building, d.street, d.barangay, "San Jose de Buenavista, Antique"]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

  return d.landmark.trim()
    ? `${main} (Landmark: ${d.landmark.trim()})`
    : main;
};

export const isDeliveryComplete = (d: DeliveryInfo) =>
  d.phone.trim().length >= 7 &&
  d.barangay.trim().length > 0 &&
  (d.building.trim().length > 0 || d.street.trim().length > 0);

const headers = () => ({
  Authorization: `Bearer ${sessionStorage.getItem("mtCafeToken") || ""}`,
  "Content-Type": "application/json",
});

export async function loadDeliveryDetails(): Promise<DeliveryInfo> {
  const response = await fetch(`${API_ORIGIN}/api/customer/delivery-details`, {
    headers: headers(),
  });
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to load delivery details.");
  }

  return { ...EMPTY_DELIVERY, ...data.details };
}

export async function saveDeliveryDetails(
  details: DeliveryInfo
): Promise<DeliveryInfo> {
  const response = await fetch(`${API_ORIGIN}/api/customer/delivery-details`, {
    method: "PUT",
    headers: headers(),
    body: JSON.stringify(details),
  });
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to save delivery details.");
  }

  return { ...EMPTY_DELIVERY, ...data.details };
}

const inputClass =
  "w-full border border-gray-200 bg-gray-50 px-4 py-3 rounded-xl text-sm outline-none focus:border-black focus:bg-white";

function Field({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-600 mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className={inputClass}
      />
    </div>
  );
}

// ==========================================
// REAL PLACES IN SAN JOSE DE BUENAVISTA, ANTIQUE
// ==========================================

// The 28 barangays of San Jose de Buenavista (Barangays 1-8 are the Poblacion).
export const BARANGAYS = [
  "Atabay",
  "Badiang",
  "Barangay 1 (Poblacion)",
  "Barangay 2 (Poblacion)",
  "Barangay 3 (Poblacion)",
  "Barangay 4 (Poblacion)",
  "Barangay 5 (Poblacion)",
  "Barangay 6 (Poblacion)",
  "Barangay 7 (Poblacion)",
  "Barangay 8 (Poblacion)",
  "Bariri",
  "Bugarot",
  "Cansadan",
  "Durog",
  "Funda-Dalipe",
  "Igbonglo",
  "Inabasan",
  "Madrangca",
  "Magcalon",
  "Malaiba",
  "Maybato Norte",
  "Maybato Sur",
  "Mojon",
  "Pantao",
  "San Angel",
  "San Fernando",
  "San Pedro",
  "Supa",
];

type Place = { label: string; sub: string };

// Well-known places that always show up in the suggestions.
const KNOWN_PLACES: Place[] = [
  { label: "Evelio B. Javier Freedom Park", sub: "Across the Provincial Capitol" },
  { label: "Antique Provincial Capitol", sub: "San Jose de Buenavista" },
  { label: "San Jose Municipal Hall", sub: "San Jose de Buenavista" },
  { label: "Binirayan Sports Complex", sub: "San Jose de Buenavista" },
  { label: "San Jose Boulevard Esplanade", sub: "San Jose de Buenavista" },
  { label: "St. Anthony's College", sub: "San Jose de Buenavista" },
];

// Search area = around San Jose de Buenavista (lon/lat box).
const PLACE_SEARCH_BOX = "121.88,10.70,121.98,10.80";

// Live suggestions of real streets and places from OpenStreetMap
// (Photon search). If it can't be reached, the known places and plain
// typing still work.
async function searchPlaces(query: string, signal: AbortSignal) {
  const url =
    "https://photon.komoot.io/api/?limit=8&lat=10.7434&lon=121.9411" +
    `&bbox=${PLACE_SEARCH_BOX}&q=${encodeURIComponent(query)}`;

  const response = await fetch(url, { signal });
  if (!response.ok) return [];

  const data = await response.json();
  const seen = new Set<string>();
  const places: Place[] = [];

  for (const feature of data.features || []) {
    const props = feature.properties || {};
    const label = String(props.name || props.street || "").trim();
    if (!label) continue;

    const sub = [
      props.name && props.street && props.street !== props.name
        ? props.street
        : "",
      props.district || props.locality || "",
      props.city || "",
    ]
      .filter(Boolean)
      .join(", ");

    const key = `${label}|${sub}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    places.push({ label, sub });
  }

  return places;
}

function PlaceInput({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
}) {
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const typed = useRef(false); // only search after the customer types

  useEffect(() => {
    const query = value.trim();

    if (!open || !typed.current || query.length < 3) {
      setFound([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        setFound(await searchPlaces(query, controller.signal));
      } catch {
        // Offline or blocked: the known places still work.
      } finally {
        setSearching(false);
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  const term = value.trim().toLowerCase();
  const known = KNOWN_PLACES.filter(
    (place) => !term || place.label.toLowerCase().includes(term)
  );
  const suggestions = [
    ...known,
    ...found.filter((place) => !known.some((k) => k.label === place.label)),
  ].slice(0, 8);

  return (
    <div className="relative">
      <label className="block text-xs font-bold text-gray-600 mb-1.5">
        {label}
      </label>

      <input
        type="text"
        value={value}
        onChange={(e) => {
          typed.current = true;
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        className={inputClass}
      />

      {open && (suggestions.length > 0 || searching) && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((place) => (
            <button
              key={`${place.label}|${place.sub}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                typed.current = false;
                onChange(place.label);
                setOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 hover:bg-gray-50 flex items-start gap-2"
            >
              <MapPin size={14} className="mt-0.5 shrink-0 text-gray-400" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-gray-900 truncate">
                  {place.label}
                </span>
                {place.sub && (
                  <span className="block text-xs text-gray-500 truncate">
                    {place.sub}
                  </span>
                )}
              </span>
            </button>
          ))}

          {searching && (
            <p className="px-4 py-2 text-xs text-gray-400">Searching...</p>
          )}

          <p className="px-4 py-2 text-[11px] text-gray-400 border-t border-gray-100">
            Not listed? Just type it in.
          </p>
        </div>
      )}
    </div>
  );
}

// The form: phone, barangay (pick from list), street/place (search),
// building / house no. / unit, landmark (search).
export function DeliveryFields({
  value,
  onChange,
}: {
  value: DeliveryInfo;
  onChange: (next: DeliveryInfo) => void;
}) {
  const set = (field: keyof DeliveryInfo) => (text: string) =>
    onChange({ ...value, [field]: text });

  // Keep an older saved barangay visible even if it isn't in the list.
  const barangays =
    value.barangay && !BARANGAYS.includes(value.barangay)
      ? [value.barangay, ...BARANGAYS]
      : BARANGAYS;

  return (
    <div className="space-y-3">
      <Field
        label="Phone Number"
        type="tel"
        value={value.phone}
        onChange={set("phone")}
        placeholder="0908 123 4567"
        maxLength={30}
      />

      <div>
        <label className="block text-xs font-bold text-gray-600 mb-1.5">
          Barangay
        </label>
        <select
          value={value.barangay}
          onChange={(e) => set("barangay")(e.target.value)}
          className={inputClass}
        >
          <option value="">Select your barangay</option>
          {barangays.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-gray-400 mt-1">
          San Jose de Buenavista, Antique
        </p>
      </div>

      <PlaceInput
        label="Street"
        value={value.street}
        onChange={set("street")}
        placeholder="Search your street, e.g. Rizal"
        maxLength={150}
      />

      <Field
        label="Building / House No. / Unit"
        value={value.building}
        onChange={set("building")}
        placeholder="e.g. Tejares Bldg., Unit 2B"
        maxLength={150}
      />

      <PlaceInput
        label="Landmark (optional)"
        value={value.landmark}
        onChange={set("landmark")}
        placeholder="e.g. Across St. Anthony's College"
        maxLength={200}
      />
    </div>
  );
}

// ==========================================
// USED IN ORDER: shows the saved details like Shopee's "Deliver to"
// card, with a Change button. If nothing is saved yet it opens the form.
// Whatever is shown here gets saved when the order is placed.
// ==========================================
export function DeliveryDetailsCard({
  value,
  onChange,
  loading,
}: {
  value: DeliveryInfo;
  onChange: (next: DeliveryInfo) => void;
  loading: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const complete = isDeliveryComplete(value);

  if (loading) {
    return (
      <div className="py-6 flex justify-center">
        <Loader2 className="animate-spin" size={20} />
      </div>
    );
  }

  if (!complete || editing) {
    return (
      <div className="rounded-2xl border border-gray-200 p-4">
        <p className="text-sm font-bold flex items-center gap-2 mb-3">
          <MapPin size={16} />
          Delivery Details
        </p>

        <DeliveryFields value={value} onChange={onChange} />

        {complete && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="mt-3 text-sm font-bold underline"
          >
            Done
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-bold flex items-center gap-2">
          <MapPin size={16} />
          Deliver to
        </p>

        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-black"
        >
          <Pencil size={13} />
          Change
        </button>
      </div>

      <p className="text-sm text-gray-700 mt-3 flex items-center gap-2">
        <Phone size={14} className="shrink-0 text-gray-400" />
        {value.phone}
      </p>

      <p className="text-sm text-gray-700 mt-1.5 leading-relaxed break-words">
        {formatDeliveryAddress(value)}
      </p>
    </div>
  );
}

// ==========================================
// USED IN PROFILE: its own card with its own Save button.
// ==========================================
export function SavedAddressSection() {
  const [details, setDetails] = useState<DeliveryInfo>(EMPTY_DELIVERY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;

    loadDeliveryDetails()
      .then((d) => {
        if (!cancelled) setDetails(d);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async () => {
    if (saving) return;

    setSaving(true);
    setError("");
    setSaved(false);

    try {
      setDetails(await saveDeliveryDetails(details));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm md:col-span-2 md:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-black text-gray-900">Delivery Address</h2>
        <p className="mt-1 text-sm text-gray-500">
          Saved here, filled in automatically when you order.
        </p>
      </div>

      {loading ? (
        <div className="py-6 flex justify-center">
          <Loader2 className="animate-spin" size={22} />
        </div>
      ) : (
        <>
          <DeliveryFields value={details} onChange={setDetails} />

          {error && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {saved && (
            <div className="mt-4 rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
              Delivery details saved.
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-black px-7 py-3.5 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              Save Address
            </button>
          </div>
        </>
      )}
    </div>
  );
}
