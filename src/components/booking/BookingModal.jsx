import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Check, TimerOff, RotateCcw } from "lucide-react";
import SummaryPanel from "./SummaryPanel";
import TimeStep from "./TimeStep";
import DetailsStep, { emptyDetails } from "./DetailsStep";
import PaymentStep from "./PaymentStep";
import DoneStep from "./DoneStep";
import { api } from "../../lib/api";
import { consultation } from "../../data/siteData";

const STEPS = [
  { key: "time", label: "Date & time" },
  { key: "details", label: "Your details" },
  { key: "payment", label: "Payment" },
];

export const fallbackConfig = {
  timezone: "America/Toronto",
  durationMinutes: consultation.durationMinutes,
  priceCents: consultation.priceCents,
  currency: consultation.currency,
  freeMinutes: consultation.freeMinutes,
  holdMinutes: 10,
  horizonDays: 60,
  paymentMode: "demo",
};

const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallbackConfig.timezone;
  } catch {
    return fallbackConfig.timezone;
  }
};

function Stepper({ step }) {
  const index = STEPS.findIndex((s) => s.key === step);
  return (
    <ol className="flex items-center gap-1.5 sm:gap-3" aria-label="Booking progress">
      {STEPS.map((s, i) => {
        const done = i < index || step === "done";
        const current = i === index;
        return (
          <li key={s.key} className="flex items-center gap-1.5 sm:gap-3">
            <span className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition duration-300 ${
                  done
                    ? "bg-brand-500 text-navy-950"
                    : current
                      ? "bg-navy-900 text-white ring-4 ring-brand-500/20 dark:bg-white dark:text-navy-900"
                      : "bg-slate-100 text-slate-400 dark:bg-white/10 dark:text-slate-500"
                }`}
                aria-current={current ? "step" : undefined}
              >
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={`hidden text-sm font-semibold md:inline ${current ? "text-navy-900 dark:text-white" : "text-slate-400 dark:text-slate-500"}`}
              >
                {s.label}
              </span>
            </span>
            {i < STEPS.length - 1 && (
              <span className={`h-px w-5 sm:w-8 ${i < index || step === "done" ? "bg-brand-500" : "bg-slate-200 dark:bg-white/10"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function BookingModal({ open, onClose, initialDate, resumeToken }) {
  const [cfg, setCfg] = useState(fallbackConfig);
  const [step, setStep] = useState("time");
  const [timezone, setTimezone] = useState(browserZone);
  const [date, setDate] = useState(initialDate || null);
  const [slot, setSlot] = useState(null);
  const [booking, setBooking] = useState(null);
  const [details, setDetails] = useState(emptyDetails);
  const [payment, setPayment] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [refreshKey, setRefreshKey] = useState(0);
  const scrollRef = useRef(null);
  const closeRef = useRef(null);

  const held = booking && booking.status === "held";
  const remaining = held && booking.expiresAt ? new Date(booking.expiresAt).getTime() - now : null;

  // Live settings (price, duration, ...) from the admin panel
  useEffect(() => {
    if (!open) return;
    api("/config")
      .then((c) => setCfg((prev) => ({ ...prev, ...c })))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (open && initialDate) setDate(initialDate);
  }, [open, initialDate]);

  // Back from a Stripe redirect (3-D Secure etc.)
  useEffect(() => {
    if (!open || !resumeToken) return;
    setStep("done");
    setBusy(true);
    api(`/bookings/${resumeToken}`)
      .then((b) => (b.status === "confirmed" ? b : api(`/bookings/${resumeToken}/confirm`, { method: "POST", body: {} })))
      .then((b) => {
        setBooking(b);
        setStep("done");
      })
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false));
  }, [open, resumeToken]);

  // Countdown tick while a slot is held
  useEffect(() => {
    if (!held) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [held]);

  useEffect(() => {
    if (remaining != null && remaining <= 0 && (step === "details" || step === "payment")) setStep("expired");
  }, [remaining, step]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const reset = useCallback(() => {
    setStep("time");
    setSlot(null);
    setBooking(null);
    setPayment(null);
    setError("");
    setRefreshKey((k) => k + 1);
  }, []);

  const releaseHold = useCallback(() => {
    if (booking?.status === "held") api(`/bookings/${booking.token}`, { method: "DELETE" }).catch(() => {});
  }, [booking]);

  const close = useCallback(() => {
    if (step === "payment" && !window.confirm("Leave checkout? Your reserved time will be released.")) return;
    releaseHold();
    onClose();
    // Let the closing animation finish before clearing
    setTimeout(() => {
      reset();
      setDetails(emptyDetails);
    }, 300);
  }, [step, releaseHold, onClose, reset]);

  // Body scroll lock + Esc + focus
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  // Release the hold if the visitor closes the tab mid-booking
  useEffect(() => {
    if (!held) return;
    const onHide = () => {
      if (step !== "done") {
        fetch(`${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api/bookings/${booking.token}`, { method: "DELETE", keepalive: true }).catch(() => {});
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [held, booking, step]);

  // Returns true when the error was handled (expired / lost hold)
  const handleError = (err) => {
    if (err.status === 410 || err.code === "hold_lost") {
      setError(err.message);
      setStep("expired");
      return true;
    }
    return false;
  };

  // ----- Step transitions -----
  const holdSlot = async () => {
    if (!slot) return;
    // Same slot already held by us - just move on
    if (held && booking.start === slot.start && remaining > 0) {
      setStep("details");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const b = await api("/bookings/hold", { method: "POST", body: { start: slot.start, releaseToken: held ? booking.token : undefined } });
      setBooking(b);
      setNow(Date.now());
      setStep("details");
    } catch (err) {
      setError(err.message);
      setSlot(null);
      setRefreshKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const saveDetails = async () => {
    setBusy(true);
    setError("");
    try {
      const b = await api(`/bookings/${booking.token}/details`, { method: "PUT", body: details });
      const p = await api(`/bookings/${booking.token}/payment`, { method: "POST" });
      setBooking(b);
      setPayment(p);
      setStep("payment");
    } catch (err) {
      if (!handleError(err)) setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  const activeSlot = booking ? { start: booking.start, end: booking.end } : slot;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4 lg:p-6" role="dialog" aria-modal="true" aria-label="Book a consultation">
      <div className="booking-backdrop absolute inset-0 bg-navy-950/70 backdrop-blur-sm" onClick={close} />

      <div className="booking-sheet relative flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl dark:bg-navy-900 sm:h-auto sm:max-h-[94vh] sm:max-w-6xl sm:rounded-[2rem] sm:ring-1 sm:ring-slate-200/60 dark:sm:ring-white/10">
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 px-4 py-3 dark:border-white/10 sm:px-6">
          {step === "done" ? (
            <p className="font-display text-base font-extrabold text-navy-900 dark:text-white">Booking confirmed</p>
          ) : (
            <Stepper step={step === "expired" ? "details" : step} />
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close booking"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:rotate-90 hover:bg-slate-100 hover:text-navy-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className={`grid min-h-0 flex-1 lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] ${
            step === "done" ? "grid-rows-[minmax(0,1fr)]" : "grid-rows-[auto_minmax(0,1fr)]"
          }`}
        >
          {step !== "done" && <SummaryPanel cfg={cfg} slot={activeSlot} timezone={timezone} remaining={remaining} />}

          <div ref={scrollRef} className={`min-h-0 overflow-y-auto overscroll-contain ${step === "done" ? "lg:col-span-2" : ""}`}>
            {step === "time" && (
              <TimeStep
                cfg={cfg}
                timezone={timezone}
                onTimezone={setTimezone}
                date={date}
                onDate={setDate}
                slot={slot}
                onSlot={setSlot}
                onNext={holdSlot}
                busy={busy}
                error={error}
                refreshKey={refreshKey}
              />
            )}
            {step === "details" && (
              <DetailsStep
                values={details}
                onChange={setDetails}
                onBack={() => {
                  setError("");
                  setStep("time");
                }}
                onNext={saveDetails}
                busy={busy}
                error={error}
              />
            )}
            {step === "payment" && booking && (
              <PaymentStep
                cfg={cfg}
                booking={booking}
                details={details}
                payment={payment}
                remaining={remaining}
                onBack={() => setStep("details")}
                onError={handleError}
                onPaid={(b) => {
                  setBooking(b);
                  setStep("done");
                }}
              />
            )}
            {step === "done" && booking && <DoneStep booking={booking} timezone={timezone} onClose={close} />}
            {step === "done" && !booking && (
              <div className="flex flex-col items-center gap-4 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                <p role="status">{busy ? "Checking your payment…" : error}</p>
                {!busy && (
                  <button type="button" onClick={reset} className="font-bold text-brand-700 hover:underline dark:text-brand-400">
                    Start a new booking
                  </button>
                )}
              </div>
            )}
            {step === "expired" && (
              <div className="contact-pop flex flex-col items-center px-6 py-16 text-center">
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30">
                  <TimerOff className="h-9 w-9" strokeWidth={1.75} />
                </span>
                <h3 className="mt-6 font-display text-2xl font-extrabold text-navy-900 dark:text-white">Your reserved time ran out</h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {error ||
                    `We hold a time for ${cfg.holdMinutes} minutes so nobody else can book it while you check out. It has now been released - your details are saved, just pick a time again.`}
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-7 inline-flex items-center gap-2 rounded-full bg-navy-900 px-6 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-navy-900"
                >
                  <RotateCcw className="h-4 w-4" /> Pick a new time
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
