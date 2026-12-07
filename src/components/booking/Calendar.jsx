import { ChevronLeft, ChevronRight } from "lucide-react";
import { toDayString } from "../../lib/api";

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Month grid. `days` maps "YYYY-MM-DD" -> { available } from the API.
export default function Calendar({ month, onMonthChange, days, selected, onSelect, canPrev, canNext, loading }) {
  const year = month.getFullYear();
  const m = month.getMonth();
  const lead = new Date(year, m, 1).getDay();
  const count = new Date(year, m + 1, 0).getDate();
  const today = toDayString(new Date());
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="font-display text-lg font-extrabold text-navy-900 dark:text-white" aria-live="polite">
          {month.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onMonthChange(-1)}
            disabled={!canPrev}
            aria-label="Previous month"
            className="flex h-9 w-9 items-center justify-center rounded-full text-navy-900 transition hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-30 dark:text-white dark:hover:bg-white/10"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(1)}
            disabled={!canNext}
            aria-label="Next month"
            className="flex h-9 w-9 items-center justify-center rounded-full text-navy-900 transition hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-30 dark:text-white dark:hover:bg-white/10"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {WEEK.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>

      <div className={`mt-1 grid grid-cols-7 gap-y-1.5 transition-opacity ${loading ? "opacity-50" : ""}`} role="grid">
        {cells.map((day, i) => {
          if (!day) return <span key={`e${i}`} />;
          const date = toDayString(new Date(year, m, day));
          const info = days[date];
          const open = info?.available > 0;
          const isSel = selected === date;
          const isToday = today === date;
          return (
            <div key={date} className="flex justify-center">
              <button
                type="button"
                disabled={!open}
                onClick={() => onSelect(date)}
                aria-pressed={isSel}
                aria-label={`${new Date(year, m, day).toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" })}${
                  open ? `, ${info.available} times available` : ", unavailable"
                }`}
                className={`relative flex aspect-square w-full max-w-[44px] items-center justify-center rounded-full text-sm transition duration-200 ${
                  isSel
                    ? "bg-navy-900 font-bold text-white shadow-lg shadow-navy-900/25 dark:bg-brand-500 dark:text-navy-950"
                    : open
                      ? "bg-brand-50 font-bold text-brand-700 hover:scale-105 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200 dark:hover:bg-brand-500/25"
                      : "cursor-default text-slate-300 dark:text-slate-600"
                } ${isToday && !isSel ? "ring-2 ring-inset ring-brand-400" : ""}`}
              >
                {day}
                {open && !isSel && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand-500" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
