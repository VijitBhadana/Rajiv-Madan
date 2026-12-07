import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api } from "../lib/api";

const KEY = "rm-admin-token";
const AdminContext = createContext(null);

function readToken() {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}

export function AdminProvider({ children }) {
  const [token, setToken] = useState(readToken);

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* storage blocked */
    }
    setToken("");
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await api("/admin/login", { method: "POST", body: { username, password } });
    try {
      sessionStorage.setItem(KEY, res.token);
    } catch {
      /* storage blocked - stays signed in for this tab only */
    }
    setToken(res.token);
  }, []);

  // Authenticated request; a 401 signs the admin out
  const request = useCallback(
    async (path, opts = {}) => {
      try {
        return await api(`/admin${path}`, { ...opts, token });
      } catch (err) {
        if (err.status === 401) logout();
        throw err;
      }
    },
    [token, logout]
  );

  const value = useMemo(() => ({ token, login, logout, request }), [token, login, logout, request]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export const useAdmin = () => useContext(AdminContext);

// Shared small UI bits for admin pages
export function Card({ className = "", children }) {
  return (
    <div className={`rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200/70 dark:bg-navy-800 dark:ring-white/10 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

export function PageTitle({ title, text, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white">{title}</h1>
        {text && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function Notice({ tone = "error", children }) {
  if (!children) return null;
  const tones = {
    error: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30",
    success: "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-500/30",
  };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm font-semibold ring-1 ${tones[tone]}`}>
      {children}
    </p>
  );
}

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-navy-800 disabled:opacity-40 dark:bg-brand-500 dark:text-navy-950 dark:hover:bg-brand-400",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-navy-900 disabled:opacity-40 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-white/5 dark:hover:text-white",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50 disabled:opacity-40 dark:text-rose-300 dark:ring-rose-500/30 dark:hover:bg-rose-500/10",
};

export const statusStyles = {
  available: "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-500/30",
  busy: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10",
  held: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-400/30",
  confirmed: "bg-navy-900 text-white ring-navy-900 dark:bg-brand-500 dark:text-navy-950 dark:ring-brand-500",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30",
  expired: "bg-slate-50 text-slate-400 ring-slate-200 dark:bg-white/5 dark:text-slate-500 dark:ring-white/10",
  past: "bg-slate-50 text-slate-400 ring-slate-200 dark:bg-white/5 dark:text-slate-500 dark:ring-white/10",
};

export function StatusPill({ status, label }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ring-1 ${statusStyles[status] || statusStyles.busy}`}>
      {label || status}
    </span>
  );
}
