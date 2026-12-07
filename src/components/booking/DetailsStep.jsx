import { useState } from "react";
import { ArrowLeft, Building2, Phone, Video, CircleDot } from "lucide-react";
import { Input, Textarea } from "./fields";
import { StepFooter, PrimaryButton } from "./TimeStep";
import { consultation } from "../../data/siteData";

const meetingIcons = { in_person: Building2, phone: Phone, video: Video };

export const emptyDetails = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  meetingType: "in_person",
  notes: "",
  subscribe: false,
};

function validate(v) {
  const e = {};
  if (!v.firstName.trim()) e.firstName = "Please enter your first name.";
  if (!v.lastName.trim()) e.lastName = "Please enter your last name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (v.phone.replace(/\D/g, "").length < 7) e.phone = "Please enter a phone number we can reach you on.";
  return e;
}

export default function DetailsStep({ values, onChange, onBack, onNext, busy, error }) {
  const [errors, setErrors] = useState({});

  const set = (name, value) => {
    onChange({ ...values, [name]: value });
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };
  const field = (name) => ({ value: values[name], onChange: (e) => set(name, e.target.value), error: errors[name] });

  const submit = (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (!Object.keys(found).length) onNext();
  };

  return (
    <form onSubmit={submit} noValidate className="flex h-full flex-col">
      <div className="flex-1 p-5 sm:p-8">
        <h3 className="font-display text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">Your details</h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <CircleDot className="h-3 w-3" aria-hidden="true" /> All fields are required unless marked optional
        </p>

        {error && (
          <p role="alert" className="contact-shake mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
            {error}
          </p>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Input id="bk-first" label="First name" autoComplete="given-name" {...field("firstName")} />
          <Input id="bk-last" label="Last name" autoComplete="family-name" {...field("lastName")} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Input id="bk-email" type="email" label="Email" autoComplete="email" {...field("email")} />
          <Input id="bk-phone" type="tel" label="Phone number" autoComplete="tel" {...field("phone")} />
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={values.subscribe}
            onChange={(e) => set("subscribe", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
          />
          Send me tax deadlines, updates and resources by email.
        </label>

        <fieldset className="mt-6">
          <legend className="mb-2 text-[13px] font-bold text-navy-900 dark:text-slate-200">How would you like to meet?</legend>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {consultation.meetingTypes.map((t) => {
              const Icon = meetingIcons[t.value];
              const active = values.meetingType === t.value;
              return (
                <label
                  key={t.value}
                  className={`relative flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 ring-1 transition duration-200 ${
                    active
                      ? "bg-brand-50 ring-2 ring-brand-500 dark:bg-brand-500/10"
                      : "bg-white ring-slate-200 hover:ring-brand-300 dark:bg-navy-950/60 dark:ring-white/10 dark:hover:ring-brand-500/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="meetingType"
                    value={t.value}
                    checked={active}
                    onChange={() => set("meetingType", t.value)}
                    className="sr-only"
                  />
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                      active ? "bg-brand-500 text-navy-950" : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-navy-900 dark:text-white">{t.label}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{t.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <Textarea
          id="bk-notes"
          label="Brief description of your matter (optional)"
          className="mt-6"
          rows={4}
          placeholder="e.g. Incorporating my business and need help with T2 and payroll setup"
          {...field("notes")}
        />
      </div>

      <StepFooter>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <PrimaryButton type="submit" busy={busy} disabled={busy}>
          Continue to payment
        </PrimaryButton>
      </StepFooter>
    </form>
  );
}
