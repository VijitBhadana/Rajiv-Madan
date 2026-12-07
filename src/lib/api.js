// Tiny client for the booking API in /backend.
// Dev: Vite proxies /api to http://localhost:5000 (see vite.config.js).
// Production: set VITE_API_URL to the deployed backend, e.g. https://api.example.com
const BASE = `${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api`;

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api(path, { method = "GET", body, token } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the booking service. Please check your connection or call the office.", 0, "network");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || "Something went wrong. Please try again.", res.status, data.code);
  return data;
}

// ---------- Money / time formatting shared by booking + admin ----------
export function formatMoney(cents, currency = "CAD") {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).format(cents / 100);
}

export function formatTime(iso, timeZone) {
  return new Intl.DateTimeFormat("en-CA", { hour: "numeric", minute: "2-digit", hour12: true, timeZone })
    .format(new Date(iso))
    .replace(/\s?([ap])\.?m\.?/i, (_, p) => ` ${p.toUpperCase()}M`);
}

export function formatDate(iso, timeZone, opts = { weekday: "long", month: "long", day: "numeric", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-CA", { ...opts, timeZone }).format(new Date(iso));
}

// Calendar date ("2026-10-19") of an instant as seen in `timeZone`
export function dayIn(iso, timeZone) {
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(new Date(iso));
}

// Fetch every slot for [from, to] (padded a day each side so timezone shifts are covered)
export function fetchSlots(from, to) {
  const pad = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return toDayString(x);
  };
  return api(`/availability/slots?from=${pad(from, -1)}&to=${pad(to, 1)}`);
}

// "2026-10-19" -> Date at local noon (safe for weekday/day maths in any zone)
export function parseDay(date) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function toDayString(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
