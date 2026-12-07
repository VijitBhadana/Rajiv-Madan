import { useEffect, useMemo, useState } from "react";
import { Lock, CalendarX2, Globe2, ArrowRight, Loader2, Sun, Sunset, Sunrise, Moon } from "lucide-react";
import Calendar from "./Calendar";
import { Select } from "./fields";
import { dayIn, fetchSlots, formatDate, formatTime, parseDay } from "../../lib/api";

const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const hourIn = (iso, timeZone) =>
  Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date(iso)));

function timezones(business) {
  const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let all = [];
  try {
    all = Intl.supportedValuesOf("timeZone");
  } catch {
    all = [];
  }
  const top = [...new Set([business, browser])];
  return [...top, ...all.filter((z) => !top.includes(z))];
}

function SlotButton({ slot, timezone, selected, onPick }) {
  const label = formatTime(slot.start, timezone);
  if (slot.status !== "available") {
    return (
      <button
        type="button"
        disabled
        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-left text-sm text-slate-400 ring-1 ring-slate-200/70 dark:bg-white/[0.03] dark:text-slate-500 dark:ring-white/5"
      >
        <span className="line-through decoration-slate-300 dark:decoration-slate-600">{label}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-white/10 dark:text-slate-400">
          {slot.status === "held" && <Lock className="h-2.5 w-2.5" aria-hidden="true" />}
          {slot.status === "held" ? "On hold" : "Busy"}
        </span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onPick(slot)}
      aria-pressed={selected}
      className={`rounded-xl px-3 py-2.5 text-sm font-bold transition duration-200 ${
        selected
          ? "bg-brand-500 text-navy-950 shadow-lg shadow-brand-500/30 ring-1 ring-brand-500"
          : "bg-white text-navy-900 ring-1 ring-brand-200 hover:-translate-y-0.5 hover:bg-brand-50 hover:ring-brand-400 dark:bg-navy-950/60 dark:text-white dark:ring-brand-500/30 dark:hover:bg-brand-500/10"
      }`}
    >
      {label}
    </button>
  );
}

export default function TimeStep({ cfg, timezone, onTimezone, date, onDate, slot, onSlot, onNext, busy, error, refreshKey }) {
  const [month, setMonth] = useState(() => startOfMonth(date ? parseDay(date) : new Date()));
  const [allSlots, setAllSlots] = useState([]);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [loadError, setLoadError] = useState("");
  const zones = useMemo(() => timezones(cfg.timezone), [cfg.timezone]);

  const firstMonth = startOfMonth(new Date());
  const lastDay = new Date();
  lastDay.setDate(lastDay.getDate() + cfg.horizonDays);
  const lastMonth = startOfMonth(lastDay);

  // All slots for the visible month, fetched once per month
  useEffect(() => {
    let alive = true;
    const from = month < firstMonth ? new Date() : month;
    const to = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    setLoadingMonth(true);
    fetchSlots(from, to)
      .then((res) => {
        if (!alive) return;
        setAllSlots(res.slots);
        setLoadError("");
      })
      .catch((e) => alive && setLoadError(e.message))
      .finally(() => alive && setLoadingMonth(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, refreshKey]);

  // Group by the visitor's own calendar date (so "Monday" means Monday where they are)
  const days = useMemo(() => {
    const map = {};
    for (const s of allSlots) {
      const d = dayIn(s.start, timezone);
      map[d] ??= { date: d, available: 0, slots: [] };
      map[d].slots.push(s);
      if (s.status === "available") map[d].available += 1;
    }
    return map;
  }, [allSlots, timezone]);

  // Jump to the first open day when nothing is selected yet
  useEffect(() => {
    if (date) return;
    const first = Object.values(days)
      .filter((d) => d.available > 0)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    if (first) onDate(first.date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  // Keep the calendar on the month of the chosen date (e.g. a "Next available" shortcut)
  useEffect(() => {
    if (!date) return;
    const d = parseDay(date);
    if (d.getFullYear() !== month.getFullYear() || d.getMonth() !== month.getMonth()) setMonth(startOfMonth(d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const changeMonth = (delta) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  const slots = (date && days[date]?.slots) || [];
  const loadingDay = loadingMonth && slots.length === 0;
  const nextOpen = Object.values(days)
    .filter((d) => d.available > 0 && d.date > (date || ""))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const groups = [
    { label: "Night", icon: Moon, list: slots.filter((s) => hourIn(s.start, timezone) < 6) },
    { label: "Morning", icon: Sunrise, list: slots.filter((s) => hourIn(s.start, timezone) >= 6 && hourIn(s.start, timezone) < 12) },
    { label: "Afternoon", icon: Sun, list: slots.filter((s) => hourIn(s.start, timezone) >= 12 && hourIn(s.start, timezone) < 17) },
    { label: "Evening", icon: Sunset, list: slots.filter((s) => hourIn(s.start, timezone) >= 17) },
  ];
  const anyOpen = slots.some((s) => s.status === "available");

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 p-5 sm:p-8">
        <h3 className="font-display text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">Select a date & time</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Highlighted dates have open times. Busy times are shown so you can plan around them.</p>

        {(loadError || error) && (
          <p role="alert" className="contact-shake mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
            {error || loadError}
          </p>
        )}

        <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <div>
            <Calendar
              month={month}
              onMonthChange={changeMonth}
              days={days}
              selected={date}
              onSelect={(d) => {
                onDate(d);
                onSlot(null);
              }}
              canPrev={month > firstMonth}
              canNext={month < lastMonth}
              loading={loadingMonth}
            />
            <div className="mt-6">
              <Select id="bk-timezone" label={<span className="inline-flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5" /> Timezone</span>} value={timezone} onChange={(e) => onTimezone(e.target.value)}>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z.replace(/_/g, " ")}
                    {z === cfg.timezone ? " (office)" : ""}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="min-w-0">
            <p className="font-display text-lg font-extrabold text-navy-900 dark:text-white">
              {date ? formatDate(`${date}T12:00:00`, undefined, { weekday: "long", month: "long", day: "numeric" }) : "Pick a date"}
            </p>

            <div className="mt-4 max-h-[380px] overflow-y-auto pr-1 [scrollbar-width:thin]">
              {loadingDay ? (
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />
                  ))}
                </div>
              ) : !date || slots.length === 0 || !anyOpen ? (
                <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-white/10">
                  <CalendarX2 className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-slate-500 dark:text-slate-400">No available times</p>
                  {nextOpen && (
                    <button
                      type="button"
                      onClick={() => onDate(nextOpen.date)}
                      className="mt-3 text-sm font-bold text-brand-700 hover:underline dark:text-brand-400"
                    >
                      Jump to {formatDate(`${nextOpen.date}T12:00:00`, undefined, { weekday: "short", month: "short", day: "numeric" })}
                    </button>
                  )}
                  {slots.length > 0 && (
                    <div className="mt-5 grid w-full grid-cols-2 gap-2 opacity-70">
                      {slots.map((s) => (
                        <SlotButton key={s.start} slot={s} timezone={timezone} />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {groups
                    .filter((g) => g.list.length)
                    .map(({ label, icon: Icon, list }) => (
                      <div key={label}>
                        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {list.map((s) => (
                            <SlotButton key={s.start} slot={s} timezone={timezone} selected={slot?.start === s.start} onPick={onSlot} />
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
            {timezone !== cfg.timezone && slots.length > 0 && (
              <p className="mt-3 text-xs text-slate-400">Times shown in {timezone.replace(/_/g, " ")}. Office time is {cfg.timezone.replace(/_/g, " ")}.</p>
            )}
          </div>
        </div>
      </div>

      <StepFooter>
        <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
          {slot ? `Your time is held for ${cfg.holdMinutes} minutes once you continue.` : "Choose a time to continue."}
        </p>
        <PrimaryButton onClick={onNext} disabled={!slot || busy} busy={busy}>
          Next
        </PrimaryButton>
      </StepFooter>
    </div>
  );
}

export function StepFooter({ children }) {
  return (
    <div className="sticky bottom-0 z-10 flex items-center justify-between gap-4 border-t border-slate-200/70 bg-white/90 px-5 py-4 backdrop-blur-md dark:border-white/10 dark:bg-navy-900/90 sm:px-8">
      {children}
    </div>
  );
}

export function PrimaryButton({ children, busy, className = "", icon: Icon = ArrowRight, ...props }) {
  return (
    <button
      type="button"
      className={`careers-shine group relative ml-auto inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-navy-900 py-2 pl-6 pr-2 text-sm font-bold text-white shadow-lg shadow-navy-900/25 transition hover:-translate-y-0.5 hover:bg-navy-800 disabled:pointer-events-none disabled:opacity-40 dark:bg-white dark:text-navy-900 dark:hover:bg-slate-200 ${className}`}
      {...props}
    >
      {children}
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-navy-950 transition duration-300 group-hover:scale-110">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4 transition group-hover:translate-x-0.5" />}
      </span>
    </button>
  );
}
