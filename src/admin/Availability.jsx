import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Trash2, Ban, CalendarClock, Coffee, Sun, Loader2, Lock, UserRound, Info } from "lucide-react";
import { useAdmin, Card, PageTitle, Notice, btn, statusStyles } from "./AdminContext";
import { Input } from "../components/booking/fields";
import { formatTime, parseDay, toDayString } from "../lib/api";

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function MonthGrid({ month, setMonth, days, selected, onSelect }) {
  const y = month.getFullYear();
  const m = month.getMonth();
  const lead = new Date(y, m, 1).getDay();
  const count = new Date(y, m + 1, 0).getDate();
  const today = toDayString(new Date());
  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="font-display text-lg font-extrabold text-navy-900 dark:text-white">
          {month.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}
        </p>
        <div className="flex gap-1">
          {[-1, 1].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setMonth(new Date(y, m + d, 1))}
              aria-label={d < 0 ? "Previous month" : "Next month"}
              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 dark:text-white dark:hover:bg-white/10"
            >
              {d < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
        {WEEK.map((d) => (
          <span key={d} className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }).map((_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = toDayString(new Date(y, m, i + 1));
          const info = days[date];
          const sel = date === selected;
          const past = date < today;
          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelect(date)}
              className={`flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition ${
                sel
                  ? "bg-navy-900 text-white dark:bg-brand-500 dark:text-navy-950"
                  : past
                    ? "text-slate-300 hover:bg-slate-50 dark:text-slate-600 dark:hover:bg-white/5"
                    : "text-navy-900 hover:bg-brand-50 dark:text-white dark:hover:bg-white/5"
              } ${date === today && !sel ? "ring-2 ring-inset ring-brand-400" : ""}`}
            >
              <span className="font-bold">{i + 1}</span>
              {info && !past && (
                <span className={`text-[9px] font-semibold ${sel ? "opacity-80" : info.available ? "text-brand-600 dark:text-brand-400" : "text-slate-400"}`}>
                  {info.total ? `${info.available}/${info.total}` : "off"}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Numbers show free slots / total slots that clients can see.
      </p>
    </Card>
  );
}

export default function Availability() {
  const { request } = useAdmin();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [days, setDays] = useState({});
  const [date, setDate] = useState(() => toDayString(new Date()));
  const [day, setDay] = useState(null);
  const [tz, setTz] = useState("America/Toronto");
  const [mode, setMode] = useState("busy");
  const [form, setForm] = useState({ startTime: "10:00", endTime: "11:00", note: "" });
  const [msg, setMsg] = useState({ tone: "error", text: "" });
  const [saving, setSaving] = useState(false);

  const loadMonth = useCallback(() => {
    const from = toDayString(month);
    const to = toDayString(new Date(month.getFullYear(), month.getMonth() + 1, 0));
    request(`/availability?from=${from}&to=${to}`)
      .then((r) => {
        setDays(Object.fromEntries(r.days.map((d) => [d.date, d])));
        setTz(r.timezone);
      })
      .catch((e) => setMsg({ tone: "error", text: e.message }));
  }, [month, request]);

  const loadDay = useCallback(() => {
    request(`/schedule/${date}`)
      .then(setDay)
      .catch((e) => setMsg({ tone: "error", text: e.message }));
  }, [date, request]);

  useEffect(loadMonth, [loadMonth]);
  useEffect(loadDay, [loadDay]);

  const refresh = () => {
    loadDay();
    loadMonth();
  };

  const run = async (fn, success) => {
    setSaving(true);
    setMsg({ text: "" });
    try {
      await fn();
      setMsg({ tone: "success", text: success });
      refresh();
    } catch (e) {
      setMsg({ tone: "error", text: e.message });
    } finally {
      setSaving(false);
    }
  };

  const addBlock = (body, success) => run(() => request("/blocks", { method: "POST", body: { date, ...body } }), success);
  const removeBlock = (id) => run(() => request(`/blocks/${id}`, { method: "DELETE" }), "Removed.");

  const blocks = day?.blocks.filter((b) => b.date === date) || [];
  const dayOff = blocks.find((b) => b.kind === "off");
  const openBlocks = blocks.filter((b) => b.kind === "open");
  const busyBlocks = blocks.filter((b) => b.kind === "busy");
  const bookingAt = (slot) => day?.bookings.find((b) => b.start_at < slot.end && b.end_at > slot.start && b.status === "confirmed");
  const blockAt = (slot) => busyBlocks.find((b) => b.start_time === slot.local);

  // One click on a free slot = busy for that slot; click again to free it
  const toggleSlot = (slot) => {
    if (slot.status === "available") {
      const end = formatTime(slot.end, tz);
      addBlock({ kind: "busy", startTime: slot.local, endTime: day.slots.find((s) => s.start === slot.end)?.local || to24(end), note: "Busy" }, `Marked ${formatTime(slot.start, tz)} as busy.`);
    } else if (slot.status === "busy") {
      const b = blockAt(slot);
      if (b) removeBlock(b.id);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (mode === "off") return addBlock({ kind: "off", note: form.note }, "Day marked off.");
    addBlock(
      { kind: mode, startTime: form.startTime, endTime: form.endTime, note: form.note },
      mode === "busy" ? "Busy time added - clients will see it as Busy." : "Free hours set for this date."
    );
  };

  const nice = parseDay(date).toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <div>
      <PageTitle title="Availability" text={`Pick a date to block busy times, set special hours or take the day off. Times are in ${tz.replace(/_/g, " ")}.`} />

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-6">
          <MonthGrid month={month} setMonth={setMonth} days={days} selected={date} onSelect={setDate} />

          <Card>
            <h2 className="font-display text-lg font-extrabold text-navy-900 dark:text-white">Legend</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {[
                ["available", "Free - bookable"],
                ["busy", "Busy (blocked)"],
                ["held", "Client checking out"],
                ["confirmed", "Booked"],
              ].map(([k, label]) => (
                <li key={k} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className={`h-3 w-3 rounded ring-1 ${statusStyles[k]}`} /> {label}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600 dark:text-brand-400">
                  {dayOff ? "Day off" : openBlocks.length ? "Special hours" : "Regular weekly hours"}
                </p>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-navy-900 dark:text-white">{nice}</h2>
              </div>
              {saving && <Loader2 className="h-5 w-5 animate-spin text-brand-500" />}
            </div>

            <div className="mt-4">
              <Notice tone={msg.tone}>{msg.text}</Notice>
            </div>

            {!day ? (
              <div className="mt-5 h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
            ) : day.slots.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
                {dayOff ? "You're off this day - clients can't book it." : "No working hours on this day. Set free hours below to open it up."}
              </p>
            ) : (
              <>
                <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">Tip: click a free slot to mark it busy, click a busy slot to free it again.</p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {day.slots.map((s) => {
                    const booking = bookingAt(s);
                    const status = booking ? "confirmed" : s.status;
                    const block = s.status === "busy" && !booking ? blockAt(s) : null;
                    const clickable = !saving && (status === "available" || (status === "busy" && block));
                    return (
                      <button
                        key={s.start}
                        type="button"
                        disabled={!clickable}
                        onClick={() => toggleSlot(s)}
                        title={booking ? `${booking.first_name} ${booking.last_name}` : block?.note || ""}
                        className={`rounded-xl px-3 py-2.5 text-left ring-1 transition ${statusStyles[status]} ${clickable ? "hover:-translate-y-0.5 hover:shadow-md" : "cursor-default"}`}
                      >
                        <span className="block text-sm font-bold">{formatTime(s.start, tz)}</span>
                        <span className="flex items-center gap-1 truncate text-[11px] opacity-80">
                          {status === "confirmed" && <UserRound className="h-3 w-3 shrink-0" />}
                          {status === "held" && <Lock className="h-3 w-3 shrink-0" />}
                          {status === "confirmed"
                            ? `${booking.first_name} ${booking.last_name}`
                            : status === "busy"
                              ? block?.note || "Busy"
                              : status === "held"
                                ? "On hold"
                                : status === "past"
                                  ? "Past"
                                  : "Free"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </Card>

          <Card>
            <h2 className="font-display text-lg font-extrabold text-navy-900 dark:text-white">Change this date</h2>
            <div className="mt-4 grid grid-cols-3 gap-2" role="tablist">
              {[
                { key: "busy", label: "Mark busy", icon: Ban },
                { key: "open", label: "Set free hours", icon: Sun },
                { key: "off", label: "Day off", icon: Coffee },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={mode === key}
                  onClick={() => setMode(key)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-bold transition sm:flex-row sm:justify-center sm:text-sm ${
                    mode === key
                      ? "bg-navy-900 text-white dark:bg-brand-500 dark:text-navy-950"
                      : "bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              {mode === "busy" && "Block a time you're in a meeting. Clients see it as Busy and can't book it."}
              {mode === "open" && "Say \"on this date I'm free from ... to ...\". This replaces your weekly hours for this date only. Add more than one range if needed."}
              {mode === "off" && "Close the whole date. Nobody can book it."}
            </p>
            <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end">
              {mode !== "off" && (
                <>
                  <Input id="blk-from" type="time" step={900} label="From" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} />
                  <Input id="blk-to" type="time" step={900} label="To" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} />
                </>
              )}
              <Input
                id="blk-note"
                label="Note (only you see this)"
                placeholder={mode === "busy" ? "e.g. Client meeting" : "Optional"}
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                className={mode === "off" ? "sm:col-span-3" : ""}
              />
              <button type="submit" disabled={saving || (mode === "off" && dayOff)} className={btn.primary}>
                <CalendarClock className="h-4 w-4" /> Save
              </button>
            </form>

            {blocks.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5 dark:border-white/5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Changes on this date</p>
                <ul className="mt-3 space-y-2">
                  {blocks.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-white/5">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-navy-900 dark:text-white">
                          {b.kind === "off" ? "Day off" : `${b.kind === "busy" ? "Busy" : "Free"} ${b.start_time} - ${b.end_time}`}
                        </p>
                        {b.note && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{b.note}</p>}
                      </div>
                      <button type="button" onClick={() => removeBlock(b.id)} disabled={saving} className={btn.danger} aria-label="Remove">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

// "11:30 AM" -> "11:30"
function to24(label) {
  const [, h, m, p] = label.match(/(\d+):(\d+)\s*([AP])M/i) || [];
  if (!h) return label;
  let hour = Number(h) % 12;
  if (p.toUpperCase() === "P") hour += 12;
  return `${String(hour).padStart(2, "0")}:${m}`;
}
