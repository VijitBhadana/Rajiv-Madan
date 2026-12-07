import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CalendarDays, Wallet, Clock, ArrowRight, Phone, Video, Building2 } from "lucide-react";
import { useAdmin, Card, PageTitle, Notice } from "./AdminContext";
import { formatDate, formatMoney, formatTime } from "../lib/api";

const meetIcon = { in_person: Building2, phone: Phone, video: Video };
const meetLabel = { in_person: "Office", phone: "Phone", video: "Video" };

export default function Overview() {
  const { request } = useAdmin();
  const [stats, setStats] = useState(null);
  const [tz, setTz] = useState("America/Toronto");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([request("/stats"), request("/settings")])
      .then(([s, settings]) => {
        setStats(s);
        setTz(settings.timezone);
      })
      .catch((e) => setError(e.message));
  }, [request]);

  const tiles = stats
    ? [
        { icon: Clock, label: "Today", value: stats.today },
        { icon: CalendarDays, label: "Next 7 days", value: stats.week },
        { icon: CalendarCheck, label: "All upcoming", value: stats.upcoming },
        { icon: Wallet, label: "Paid this month", value: formatMoney(stats.monthRevenueCents, stats.currency) },
      ]
    : [];

  return (
    <div>
      <PageTitle title="Welcome back, Rajiv" text="Your consultation bookings at a glance." />
      <Notice>{error}</Notice>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {(stats ? tiles : Array.from({ length: 4 })).map((t, i) => (
          <Card key={i} className="relative overflow-hidden">
            {t ? (
              <>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                  <t.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-3xl font-extrabold text-navy-900 dark:text-white">{t.value}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{t.label}</p>
              </>
            ) : (
              <div className="h-[104px] animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />
            )}
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold text-navy-900 dark:text-white">Next consultations</h2>
            <Link to="/admin/bookings" className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline dark:text-brand-400">
              All bookings <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {stats && stats.next.length === 0 && <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">No upcoming consultations yet.</p>}
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
            {stats?.next.map((b) => {
              const Icon = meetIcon[b.meeting_type] || Building2;
              return (
                <li key={b.id} className="flex items-center gap-4 py-3.5">
                  <div className="w-16 shrink-0 rounded-2xl bg-navy-900 py-2 text-center text-white dark:bg-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-brand-400">{formatDate(b.start_at, tz, { month: "short" })}</p>
                    <p className="font-display text-xl font-extrabold leading-none">{formatDate(b.start_at, tz, { day: "numeric" })}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-navy-900 dark:text-white">
                      {b.first_name} {b.last_name}
                    </p>
                    <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                      {formatTime(b.start_at, tz)} · {b.email} · {b.phone}
                    </p>
                  </div>
                  <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300 sm:inline-flex">
                    <Icon className="h-3.5 w-3.5" /> {meetLabel[b.meeting_type]}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="bg-gradient-to-br from-navy-950 via-navy-800 to-brand-700 !ring-0">
          <h2 className="font-display text-xl font-extrabold text-white">Quick actions</h2>
          <p className="mt-1 text-sm text-slate-300">Keep the booking calendar accurate so clients only see times you can take.</p>
          <div className="mt-5 grid gap-2.5">
            {[
              { to: "/admin/availability", label: "Block a busy time or day off" },
              { to: "/admin/availability", label: "Set free hours for a specific date" },
              { to: "/admin/weekly-hours", label: "Change regular weekly hours" },
              { to: "/admin/settings", label: "Update price or session length" },
            ].map((a) => (
              <Link
                key={a.label}
                to={a.to}
                className="group flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-white/20"
              >
                {a.label}
                <ArrowRight className="h-4 w-4 text-brand-400 transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
