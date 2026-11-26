// auth.ts
// Per-tab session handling for M&T Cafe.
//
// sessionStorage belongs to ONE browser tab/window, so:
//  - a copied URL opened in a new tab/window has no login -> login page
//  - one window can be admin and another a customer at the same time

export type Role = "admin" | "cashier" | "customer";
export type Access = Role | "guest" | null;

const TOKEN_KEY = "mtCafeToken";
const USER_KEY = "mtCafeUser";
const ACCESS_KEY = "mtCafeAccess";

const isRole = (value: unknown): value is Role =>
  value === "admin" || value === "cashier" || value === "customer";

export const getToken = () => sessionStorage.getItem(TOKEN_KEY) || "";

// Reads the payload of a JWT (no verification: the SERVER does that).
function decodePayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;

    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);

    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function isExpired(token: string) {
  const payload = decodePayload(token);
  const exp = payload && typeof payload.exp === "number" ? payload.exp : null;

  // No exp claim: let the server decide.
  return exp !== null && exp * 1000 <= Date.now();
}

export function saveSession(token: string, user: unknown, role: Role) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user ?? {}));
  sessionStorage.setItem(ACCESS_KEY, role);
}

export function saveGuest() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.setItem(ACCESS_KEY, "guest");
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(ACCESS_KEY);
}

// What this tab is currently allowed to be.
export function getAccess(): Access {
  const saved = (sessionStorage.getItem(ACCESS_KEY) || "")
    .toLowerCase()
    .trim();

  if (saved === "guest") return "guest";

  const token = getToken();
  if (!token) return null;

  if (isExpired(token)) {
    clearSession();
    return null;
  }

  // If the token itself carries a role, trust it over the stored value.
  const payload = decodePayload(token);
  const tokenRole = String(payload?.role ?? "").toLowerCase();

  if (isRole(tokenRole)) return tokenRole;
  if (isRole(saved)) return saved;

  return null;
}

// fetch() with the login token attached. On 401 the tab is logged out and
// App sends it back to the login page.
export async function authFetch(url: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${getToken()}`,
    },
  });

  if (response.status === 401) {
    clearSession();
    window.dispatchEvent(new Event("authChanged"));
  }

  return response;
}

// ------------------------------------------------------------------
// COPIED-WINDOW PROTECTION
// Browsers copy a tab's sessionStorage when a window is opened FROM it
// (link with target="_blank", window.open, "Duplicate tab", dragging a tab
// out). That would make the new window start as the same account, with no
// way to reach the login page. Every tab therefore gets a unique id and
// announces it in a shared registry; a tab that starts with an id another
// live tab is already using knows it is a copy, drops the copied login and
// takes a new id.
// ------------------------------------------------------------------

const TAB_ID_KEY = "mtCafeTabId";
const TABS_KEY = "mtCafeLiveTabs";
const HEARTBEAT_MS = 5000;
const STALE_MS = 120000;

type TabRegistry = Record<string, number>;

function readTabs(): TabRegistry {
  try {
    return JSON.parse(localStorage.getItem(TABS_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeTabs(tabs: TabRegistry) {
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify(tabs));
  } catch {
    // Storage may be unavailable; the login still works per tab.
  }
}

function newTabId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function initTabIdentity() {
  if (typeof window === "undefined") return;

  // Run once per page load (also survives hot reloads in development).
  const flagged = window as unknown as { __mtTabInit?: boolean };
  if (flagged.__mtTabInit) return;
  flagged.__mtTabInit = true;

  let id = sessionStorage.getItem(TAB_ID_KEY);

  if (id) {
    const lastSeen = readTabs()[id];

    if (lastSeen && Date.now() - lastSeen < STALE_MS) {
      // Another live tab owns this id: this window is a copy.
      clearSession();
      id = null;
    }
  }

  if (!id) {
    id = newTabId();
    sessionStorage.setItem(TAB_ID_KEY, id);
  }

  const tabId = id;

  const beat = () => {
    const tabs = readTabs();
    const now = Date.now();

    for (const key of Object.keys(tabs)) {
      if (now - tabs[key] > STALE_MS * 3) delete tabs[key];
    }

    tabs[tabId] = now;
    writeTabs(tabs);
  };

  beat();
  window.setInterval(beat, HEARTBEAT_MS);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) beat();
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) beat();
  });

  // Free the id when the tab closes or reloads, so a reload is never
  // mistaken for a copy.
  window.addEventListener("pagehide", () => {
    const tabs = readTabs();
    delete tabs[tabId];
    writeTabs(tabs);
  });
}

initTabIdentity();
