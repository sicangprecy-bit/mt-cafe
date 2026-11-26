// Put this file at: src/config.ts
//
// Locally (no .env needed) it uses http://localhost:5000.
// On Vercel, set VITE_API_URL to your hosted backend, e.g.
//   VITE_API_URL=https://mt-cafe-api.onrender.com
// (no trailing slash), then redeploy.

const raw = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const API_ORIGIN: string = String(raw).replace(/\/+$/, "");
