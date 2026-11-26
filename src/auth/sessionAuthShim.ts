// sessionAuthShim.ts
// Import this FIRST in src/main.tsx:  import "./sessionAuthShim";
//
// Makes the three login keys live in per-tab sessionStorage even in files
// that still call localStorage (Login, Navbar, Profile, Order, Admin pages...).
// Result: every window/tab has its own login, and a URL pasted into a new
// window or another browser starts logged out -> login page.
// Other localStorage keys (cart, etc.) are untouched.

import "./auth"; // runs the copied-window check first

const AUTH_KEYS = new Set(["mtCafeToken", "mtCafeUser", "mtCafeAccess"]);

const proto = Storage.prototype;
const originalGet = proto.getItem;
const originalSet = proto.setItem;
const originalRemove = proto.removeItem;

const isLocalAuthKey = (storage: Storage, key: string) =>
  storage === window.localStorage && AUTH_KEYS.has(String(key));

proto.getItem = function (this: Storage, key: string) {
  return isLocalAuthKey(this, key)
    ? originalGet.call(window.sessionStorage, key)
    : originalGet.call(this, key);
};

proto.setItem = function (this: Storage, key: string, value: string) {
  if (isLocalAuthKey(this, key)) {
    originalSet.call(window.sessionStorage, key, value);
  } else {
    originalSet.call(this, key, value);
  }
};

proto.removeItem = function (this: Storage, key: string) {
  if (isLocalAuthKey(this, key)) {
    originalRemove.call(window.sessionStorage, key);
  } else {
    originalRemove.call(this, key);
  }
};

// Remove any old shared logins left in localStorage from before this change.
AUTH_KEYS.forEach((key) => originalRemove.call(window.localStorage, key));

// Visible proof in the browser console (F12) that this file is running.
console.info("[M&T] sessionAuthShim active: login is stored per tab.");
