import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { useAdmin, Card, PageTitle, Notice, btn } from "./AdminContext";
import { Input, Select } from "../components/booking/fields";

const fields = [
  { key: "price", label: "Consultation price", hint: "Shown to clients and charged at checkout", step: "0.01", suffix: "currency" },
  { key: "slot_minutes", label: "Session length (minutes)", hint: "Also the gap between bookable start times" },
  { key: "free_minutes", label: "Free minutes", hint: "Shown as \"First X minutes free\"" },
  { key: "hold_minutes", label: "Checkout hold (minutes)", hint: "How long a slot stays locked while a client pays" },
  { key: "min_notice_minutes", label: "Minimum notice (minutes)", hint: "No bookings closer than this to now" },
  { key: "horizon_days", label: "Booking window (days)", hint: "How far ahead clients can book" },
];

export default function SettingsPage() {
  const { request } = useAdmin();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({ text: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    request("/settings")
      .then((s) => setForm({ ...s, price: (s.price_cents / 100).toFixed(2) }))
      .catch((e) => setMsg({ tone: "error", text: e.message }));
  }, [request]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ text: "" });
    try {
      const body = {
        price_cents: Math.round(Number(form.price) * 100),
        slot_minutes: Number(form.slot_minutes),
        free_minutes: Number(form.free_minutes),
        hold_minutes: Number(form.hold_minutes),
        min_notice_minutes: Number(form.min_notice_minutes),
        horizon_days: Number(form.horizon_days),
        timezone: form.timezone,
        currency: form.currency,
      };
      const s = await request("/settings", { method: "PUT", body });
      setForm({ ...s, price: (s.price_cents / 100).toFixed(2) });
      setMsg({ tone: "success", text: "Settings saved." });
    } catch (err) {
      setMsg({ tone: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  let zones = [];
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    zones = ["America/Toronto"];
  }

  return (
    <form onSubmit={save}>
      <PageTitle title="Settings" text="Price, session length and booking rules for the consultation page.">
        <button type="submit" disabled={saving || !form} className={btn.primary}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
        </button>
      </PageTitle>
      <div className="mb-4">
        <Notice tone={msg.tone}>{msg.text}</Notice>
      </div>
      <Card>
        {!form ? (
          <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map((f) => (
              <Input
                key={f.key}
                id={`set-${f.key}`}
                type="number"
                min="0"
                step={f.step || "1"}
                label={f.suffix ? `${f.label} (${form.currency})` : f.label}
                hint={f.hint}
                value={form[f.key]}
                onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
              />
            ))}
            <Select id="set-tz" label="Office timezone" hint="Weekly hours and blocks are in this timezone" value={form.timezone} onChange={(e) => setForm((s) => ({ ...s, timezone: e.target.value }))}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
            <Select id="set-cur" label="Currency" value={form.currency} onChange={(e) => setForm((s) => ({ ...s, currency: e.target.value }))}>
              {["CAD", "USD"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
        )}
      </Card>
      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
        The admin username and password are set in <code className="rounded bg-slate-100 px-1 dark:bg-white/10">backend/.env</code> (ADMIN_USERNAME / ADMIN_PASSWORD).
      </p>
    </form>
  );
}
