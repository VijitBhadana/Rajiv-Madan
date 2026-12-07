import { ChevronDown } from "lucide-react";

const base =
  "block w-full rounded-xl bg-white px-4 py-3 text-[15px] text-navy-900 outline-none ring-1 transition duration-200 placeholder:text-slate-400 focus:shadow-[0_0_0_4px_rgba(20,184,166,0.15)] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-navy-950/60 dark:text-white dark:placeholder:text-slate-500";
const ok = "ring-slate-200 hover:ring-slate-300 focus:ring-brand-500 dark:ring-white/10 dark:hover:ring-white/20 dark:focus:ring-brand-500";
const bad = "ring-rose-400 focus:ring-rose-500";

export function FieldShell({ id, label, error, hint, className = "", children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-bold text-navy-900 dark:text-slate-200">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="contact-shake mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      )}
    </div>
  );
}

export function Input({ id, label, error, hint, className, inputClassName = "", ...props }) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${base} ${error ? bad : ok} ${inputClassName}`}
        {...props}
      />
    </FieldShell>
  );
}

export function Textarea({ id, label, error, hint, className, ...props }) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <textarea
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        className={`${base} min-h-[110px] resize-y ${error ? bad : ok}`}
        {...props}
      />
    </FieldShell>
  );
}

export function Select({ id, label, error, hint, className, children, ...props }) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <div className="relative">
        <select
          id={id}
          name={id}
          aria-invalid={Boolean(error)}
          className={`${base} appearance-none pr-10 ${error ? bad : ok}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      </div>
    </FieldShell>
  );
}
