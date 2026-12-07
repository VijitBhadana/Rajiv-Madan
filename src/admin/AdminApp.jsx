import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, Link } from "react-router-dom";
import { LayoutDashboard, CalendarClock, CalendarRange, ListChecks, Settings2, LogOut, Lock, User, Loader2, ExternalLink, Menu, X } from "lucide-react";
import logo from "../assets/logo.webp";
import ThemeToggle from "../components/ThemeToggle";
import { AdminProvider, useAdmin } from "./AdminContext";
import { Input } from "../components/booking/fields";
import Overview from "./Overview";
import Availability from "./Availability";
import WeeklyHours from "./WeeklyHours";
import Bookings from "./Bookings";
import SettingsPage from "./Settings";

const nav = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/availability", label: "Availability", icon: CalendarClock },
  { to: "/admin/weekly-hours", label: "Weekly hours", icon: CalendarRange },
  { to: "/admin/bookings", label: "Bookings", icon: ListChecks },
  { to: "/admin/settings", label: "Settings", icon: Settings2 },
];

function Login() {
  const { login } = useAdmin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy-950 p-4">
      <div className="bg-dot-grid-light pointer-events-none absolute inset-0" />
      <div className="careers-float pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="careers-float pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-gold-400/15 blur-3xl" style={{ animationDelay: "-3s" }} />

      <form onSubmit={submit} className="contact-pop relative w-full max-w-md rounded-[2rem] bg-white p-7 shadow-2xl dark:bg-navy-900 dark:ring-1 dark:ring-white/10 sm:p-9">
        <img src={logo} alt="" className="mx-auto h-16 w-16 rounded-full shadow-lg" />
        <h1 className="mt-5 text-center font-display text-2xl font-extrabold text-navy-900 dark:text-white">Admin sign in</h1>
        <p className="mt-1 text-center text-sm text-slate-500 dark:text-slate-400">Manage consultation availability and bookings</p>

        <div className="mt-7 space-y-4">
          <Input id="adm-user" label={<span className="inline-flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> Username</span>} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <Input id="adm-pass" type="password" label={<span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Password</span>} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p role="alert" className="contact-shake mt-4 text-sm font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
        <button
          type="submit"
          disabled={busy || !username || !password}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 py-3 text-sm font-extrabold text-navy-950 transition hover:bg-brand-400 disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
        </button>
        <Link to="/" className="mt-5 block text-center text-xs font-semibold text-slate-400 hover:text-brand-600">
          Back to website
        </Link>
      </form>
    </div>
  );
}

function Shell() {
  const { logout, request } = useAdmin();
  const [me, setMe] = useState(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    request("/me").then(setMe).catch(() => {});
  }, [request]);

  const sidebar = (
    <nav className="flex flex-col gap-1">
      {nav.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setMenu(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              isActive ? "bg-brand-500 text-navy-950 shadow-lg shadow-brand-500/20" : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`
          }
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-surface dark:bg-navy-950 lg:grid lg:grid-cols-[260px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen flex-col bg-navy-950 p-5 ring-1 ring-white/5 lg:flex">
        <div className="flex items-center gap-3 px-1">
          <img src={logo} alt="" className="h-11 w-11 rounded-full" />
          <div>
            <p className="font-serif text-base uppercase tracking-[0.08em] text-white">Rajiv Madan</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-400">Admin panel</p>
          </div>
        </div>
        <div className="mt-8 flex-1">{sidebar}</div>
        {me && (
          <div className="mb-3 rounded-2xl bg-white/5 p-3 text-xs text-slate-400 ring-1 ring-white/10">
            <p>
              Data: <span className="font-semibold text-slate-200">{me.store === "supabase" ? "Supabase" : "Local file (dev)"}</span>
            </p>
            <p className="mt-0.5">
              Payments: <span className="font-semibold text-slate-200">{me.paymentMode === "stripe" ? "Stripe (live)" : me.paymentMode === "demo" ? "Demo mode" : "Disabled"}</span>
            </p>
          </div>
        )}
        <a href="/contact" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm text-slate-400 hover:text-white">
          <ExternalLink className="h-4 w-4" /> View booking page
        </a>
        <button type="button" onClick={logout} className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm text-slate-400 hover:text-rose-300">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </aside>

      {/* Top bar (mobile) */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-950 px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <img src={logo} alt="" className="h-9 w-9 rounded-full" />
          <p className="text-sm font-bold text-white">Admin panel</p>
        </div>
        <button type="button" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu} className="rounded-xl p-2 text-white hover:bg-white/10">
          {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {menu && (
        <div className="sticky top-[60px] z-20 border-t border-white/10 bg-navy-950 p-4 lg:hidden">
          {sidebar}
          <button type="button" onClick={logout} className="mt-2 flex items-center gap-2 px-3.5 py-2 text-sm text-slate-400">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}

      <main className="min-w-0 p-4 sm:p-6 lg:p-10">
        <div className="mb-4 flex justify-end">
          <ThemeToggle />
        </div>
        <Routes>
          <Route index element={<Overview />} />
          <Route path="availability" element={<Availability />} />
          <Route path="weekly-hours" element={<WeeklyHours />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Gate() {
  const { token } = useAdmin();
  return token ? <Shell /> : <Login />;
}

export default function AdminApp() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Admin | Rajiv Madan CPA";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <AdminProvider>
      <Gate />
    </AdminProvider>
  );
}
