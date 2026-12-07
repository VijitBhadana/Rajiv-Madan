import { useEffect, useState } from "react";
import { Plus, Trash2, Save, Loader2 } from "lucide-react";
import { useAdmin, Card, PageTitle, Notice, btn } from "./AdminContext";

// ISO weekday numbers used by the API (1 = Monday)
const DAYS = [
  [1, "Monday"],
  [2, "Tuesday"],
  [3, "Wednesday"],
  [4, "Thursday"],
  [5, "Friday"],
  [6, "Saturday"],
  [7, "Sunday"],
];

const timeInput =
  "w-full rounded-xl bg-white px-3 py-2 text-sm text-navy-900 outline-none ring-1 ring-slate-200 focus:ring-brand-500 dark:bg-navy-950/60 dark:text-white dark:ring-white/10";

export default function WeeklyHours() {
  const { request } = useAdmin();
  const [hours, setHours] = useState(null);
  const [msg, setMsg] = useState({ text: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    request("/weekly-hours")
      .then((rows) => setHours(rows.map((r) => ({ weekday: r.weekday, startTime: r.start_time, endTime: r.end_time }))))
      .catch((e) => setMsg({ tone: "error", text: e.message }));
  }, [request]);

  const update = (i, patch) => setHours((h) => h.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const remove = (i) => setHours((h) => h.filter((_, j) => j !== i));
  const add = (weekday) => setHours((h) => [...h, { weekday, startTime: "10:00", endTime: "17:00" }]);

  const save = async () => {
    setSaving(true);
    setMsg({ text: "" });
    try {
      await request("/weekly-hours", { method: "PUT", body: { hours } });
      setMsg({ tone: "success", text: "Weekly hours saved. The booking calendar is updated." });
    } catch (e) {
      setMsg({ tone: "error", text: e.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageTitle title="Weekly hours" text="Your regular consulting hours. Date-specific changes on the Availability page override these.">
        <button type="button" onClick={save} disabled={saving || !hours} className={btn.primary}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save hours
        </button>
      </PageTitle>
      <div className="mb-4">
        <Notice tone={msg.tone}>{msg.text}</Notice>
      </div>

      <Card className="divide-y divide-slate-100 !p-0 dark:divide-white/5">
        {!hours && <div className="m-6 h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />}
        {hours &&
          DAYS.map(([wd, name]) => {
            const rows = hours.map((r, i) => ({ ...r, i })).filter((r) => r.weekday === wd);
            const on = rows.length > 0;
            return (
              <div key={wd} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:p-6">
                <label className="flex w-44 shrink-0 cursor-pointer items-center gap-3 pt-1.5">
                  <span className="relative inline-flex">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => (on ? setHours((h) => h.filter((r) => r.weekday !== wd)) : add(wd))}
                      className="peer sr-only"
                    />
                    <span className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-brand-500 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400 dark:bg-white/10" />
                    <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                  </span>
                  <span className={`font-bold ${on ? "text-navy-900 dark:text-white" : "text-slate-400"}`}>{name}</span>
                </label>

                <div className="flex-1 space-y-2">
                  {!on && <p className="pt-2 text-sm text-slate-400">Unavailable</p>}
                  {rows.map((r) => (
                    <div key={r.i} className="flex items-center gap-2">
                      <input type="time" step={900} aria-label={`${name} start`} value={r.startTime} onChange={(e) => update(r.i, { startTime: e.target.value })} className={timeInput} />
                      <span className="text-slate-400">–</span>
                      <input type="time" step={900} aria-label={`${name} end`} value={r.endTime} onChange={(e) => update(r.i, { endTime: e.target.value })} className={timeInput} />
                      <button type="button" onClick={() => remove(r.i)} aria-label="Remove range" className="rounded-full p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {on && (
                    <button type="button" onClick={() => add(wd)} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline dark:text-brand-400">
                      <Plus className="h-3.5 w-3.5" /> Add another range (e.g. after lunch)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
      </Card>
    </div>
  );
}
