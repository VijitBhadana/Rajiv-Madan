import { useState } from "react";
import { Clock, User, MapPin, CreditCard, Gift, Timer, ChevronDown, BadgeCheck } from "lucide-react";
import photo from "../../assets/rajiv-madan.webp";
import { consultation } from "../../data/siteData";
import { formatDate, formatMoney, formatTime } from "../../lib/api";

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-400 ring-1 ring-white/10">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold text-white">{children}</dd>
      </div>
    </div>
  );
}

export function HoldTimer({ remaining, className = "" }) {
  if (remaining == null) return null;
  const s = Math.max(0, Math.ceil(remaining / 1000));
  const low = s <= 120;
  return (
    <span
      role="timer"
      aria-label={`Time reserved for ${Math.floor(s / 60)} minutes ${s % 60} seconds`}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ring-1 ${
        low ? "bg-rose-500/15 text-rose-300 ring-rose-400/30" : "bg-gold-400/15 text-gold-400 ring-gold-400/30"
      } ${className}`}
    >
      <Timer className={`h-3.5 w-3.5 ${low ? "animate-pulse" : ""}`} aria-hidden="true" />
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
    </span>
  );
}

// Left column of the booking popup (desktop) / collapsible bar on top (mobile)
export default function SummaryPanel({ cfg, slot, timezone, remaining }) {
  const [openMobile, setOpenMobile] = useState(false);
  const price = formatMoney(cfg.priceCents, cfg.currency);

  const details = (
    <>
      <dl className="space-y-4">
        <Row icon={Clock} label="Duration">
          {cfg.durationMinutes} minutes
        </Row>
        <Row icon={User} label="Host">
          {consultation.host}
        </Row>
        <Row icon={MapPin} label="Location">
          {consultation.location}
        </Row>
        <Row icon={CreditCard} label="Payment">
          {price} {cfg.currency}
        </Row>
      </dl>

      {cfg.freeMinutes > 0 && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-gold-400/20 to-gold-400/5 p-3 ring-1 ring-gold-400/30">
          <Gift className="h-5 w-5 shrink-0 text-gold-400" aria-hidden="true" />
          <p className="text-xs font-semibold text-gold-400">
            First {cfg.freeMinutes} minutes free
            <span className="block font-normal text-slate-300">Included with every consultation.</span>
          </p>
        </div>
      )}

      {slot && (
        <div className="contact-pop mt-5 rounded-2xl bg-brand-500/15 p-4 ring-1 ring-brand-400/30">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200">Selected date & time</p>
            <HoldTimer remaining={remaining} />
          </div>
          <p className="mt-2 text-sm font-bold text-white">
            {formatTime(slot.start, timezone)} - {formatTime(slot.end, timezone)}
          </p>
          <p className="text-sm text-slate-300">{formatDate(slot.start, timezone)}</p>
          <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200">Timezone</p>
          <p className="text-sm text-slate-300">{timezone.replace(/_/g, " ")}</p>
        </div>
      )}
    </>
  );

  const header = (
    <div className="flex items-center gap-3">
      <span className="relative shrink-0">
        <img src={photo} alt="" className="h-12 w-12 rounded-2xl object-cover object-[40%_20%] ring-2 ring-brand-400/60 lg:h-14 lg:w-14" />
        <BadgeCheck className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-navy-950 text-brand-400" aria-hidden="true" />
      </span>
      <div className="min-w-0 text-left">
        <p className="truncate text-[11px] font-semibold text-slate-400">{consultation.firm}</p>
        <p className="font-display text-base font-extrabold leading-tight text-white lg:text-xl">{consultation.title}</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="relative hidden overflow-y-auto bg-navy-950 p-7 lg:block">
        <div className="bg-dot-grid-light pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative">
          {header}
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Pick a date and time for a {cfg.durationMinutes} minute consultation with {consultation.host}, {consultation.tagline.toLowerCase()} with{" "}
            {consultation.experience} of experience.
          </p>
          <div className="mt-6">{details}</div>
        </div>
      </aside>

      {/* Mobile */}
      <div className="relative bg-navy-950 lg:hidden">
        <button
          type="button"
          onClick={() => setOpenMobile((v) => !v)}
          aria-expanded={openMobile}
          className="flex w-full items-center justify-between gap-3 px-5 py-3.5"
        >
          {header}
          <span className="flex shrink-0 items-center gap-2">
            {slot && remaining != null ? <HoldTimer remaining={remaining} /> : <span className="text-sm font-bold text-brand-400">{price}</span>}
            <ChevronDown className={`h-4 w-4 text-slate-400 transition ${openMobile ? "rotate-180" : ""}`} aria-hidden="true" />
          </span>
        </button>
        <div className={`grid transition-all duration-300 ${openMobile ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <div className="px-5 pb-5">{details}</div>
          </div>
        </div>
      </div>
    </>
  );
}
