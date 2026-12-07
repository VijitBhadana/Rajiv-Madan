import { useCallback, useEffect, useState } from "react";
import { Search, XCircle, Mail, Phone, RefreshCw } from "lucide-react";
import { useAdmin, Card, PageTitle, Notice, StatusPill, btn } from "./AdminContext";
import { formatDate, formatMoney, formatTime, toDayString } from "../lib/api";

const FILTERS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "confirmed", label: "All confirmed" },
  { key: "held", label: "In checkout" },
  { key: "cancelled", label: "Cancelled" },
];
const meetLabel = { in_person: "Office", phone: "Phone", video: "Video" };

export default function Bookings() {
  const { request } = useAdmin();
  const [filter, setFilter] = useState("upcoming");
  const [rows, setRows] = useState(null);
  const [tz, setTz] = useState("America/Toronto");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState({ text: "" });
  const [open, setOpen] = useState(null);

  const load = useCallback(() => {
    setRows(null);
    const qs = filter === "upcoming" ? `?status=confirmed&from=${toDayString(new Date())}` : `?status=${filter}`;
    Promise.all([request(`/bookings${qs}`), request("/settings")])
      .then(([list, s]) => {
        setRows(list);
        setTz(s.timezone);
      })
      .catch((e) => setMsg({ tone: "error", text: e.message }));
  }, [filter, request]);

  useEffect(load, [load]);

  const cancel = async (b) => {
    const paidStripe = b.payment_provider === "stripe" && b.paid_at && !b.refunded;
    if (!window.confirm(`Cancel ${b.first_name || "this"} booking on ${formatDate(b.start_at, tz)}? The time becomes free again.`)) return;
    const refund = paidStripe && window.confirm("Also refund the payment through Stripe?");
    try {
      await request(`/bookings/${b.id}/cancel`, { method: "POST", body: { refund } });
      setMsg({ tone: "success", text: `Booking cancelled${refund ? " and refunded" : ""}.` });
      load();
    } catch (e) {
      setMsg({ tone: "error", text: e.message });
    }
  };

  const term = q.trim().toLowerCase();
  const shown = (rows || []).filter(
    (b) => !term || [b.first_name, b.last_name, b.email, b.phone].some((v) => (v || "").toLowerCase().includes(term))
  );

  return (
    <div>
      <PageTitle title="Bookings" text={`All times in ${tz.replace(/_/g, " ")}.`}>
        <button type="button" onClick={load} className={btn.ghost}>
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </PageTitle>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                filter === f.key
                  ? "bg-navy-900 text-white dark:bg-brand-500 dark:text-navy-950"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300 dark:bg-navy-800 dark:text-slate-300 dark:ring-white/10"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="relative">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, phone"
            className="w-full rounded-full bg-white py-2.5 pl-10 pr-4 text-sm outline-none ring-1 ring-slate-200 focus:ring-brand-500 dark:bg-navy-800 dark:text-white dark:ring-white/10 sm:w-72"
          />
        </label>
      </div>
      <div className="mb-4">
        <Notice tone={msg.tone}>{msg.text}</Notice>
      </div>

      <Card className="!p-0 overflow-hidden">
        {!rows && <div className="m-6 h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />}
        {rows && shown.length === 0 && <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">No bookings here yet.</p>}
        {rows && shown.length > 0 && (
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {shown.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setOpen(open === b.id ? null : b.id)}
                  aria-expanded={open === b.id}
                  className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-white/[0.03] sm:grid-cols-[150px_1fr_120px_auto]"
                >
                  <div>
                    <p className="text-sm font-bold text-navy-900 dark:text-white">{formatDate(b.start_at, tz, { weekday: "short", month: "short", day: "numeric" })}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{formatTime(b.start_at, tz)}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-navy-900 dark:text-white">{b.first_name ? `${b.first_name} ${b.last_name}` : "Details not entered yet"}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{b.email || "—"}</p>
                  </div>
                  <p className="hidden text-sm font-semibold text-slate-600 dark:text-slate-300 sm:block">{meetLabel[b.meeting_type] || "—"}</p>
                  <StatusPill status={b.status} label={b.refunded ? "refunded" : b.status} />
                </button>

                {open === b.id && (
                  <div className="contact-pop grid gap-4 bg-slate-50 px-5 py-5 text-sm dark:bg-white/[0.03] sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Client</p>
                      {b.email && (
                        <a href={`mailto:${b.email}`} className="flex items-center gap-2 font-semibold text-brand-700 hover:underline dark:text-brand-400">
                          <Mail className="h-4 w-4" /> {b.email}
                        </a>
                      )}
                      {b.phone && (
                        <a href={`tel:${b.phone}`} className="flex items-center gap-2 font-semibold text-brand-700 hover:underline dark:text-brand-400">
                          <Phone className="h-4 w-4" /> {b.phone}
                        </a>
                      )}
                      {b.subscribe && <p className="text-xs text-slate-500">Subscribed to updates</p>}
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Payment</p>
                      <p className="font-semibold text-navy-900 dark:text-white">
                        {formatMoney(b.amount_cents, b.currency)} {b.currency} · {b.paid_at ? "Paid" : "Unpaid"} {b.payment_provider ? `(${b.payment_provider})` : ""}
                      </p>
                      {b.billing?.city && (
                        <p className="text-slate-500 dark:text-slate-400">
                          {[b.billing.street, b.billing.city, b.billing.province, b.billing.postalCode].filter(Boolean).join(", ")}
                        </p>
                      )}
                      <p className="font-mono text-xs text-slate-400">Ref {b.hold_token.slice(0, 8).toUpperCase()}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Matter</p>
                      <p className="whitespace-pre-wrap text-slate-600 dark:text-slate-300">{b.notes || "No description given."}</p>
                      {b.status === "confirmed" && (
                        <button type="button" onClick={() => cancel(b)} className={btn.danger}>
                          <XCircle className="h-4 w-4" /> Cancel booking
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
