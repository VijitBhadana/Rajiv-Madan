import { useEffect, useState } from "react";
import { Clock, Gift, Sunrise, CalendarCheck, ArrowRight, Phone, ShieldCheck, Award, Check, Wallet } from "lucide-react";
import Reveal from "../Reveal";
import CardBrands from "./CardBrands";
import BookingModal, { fallbackConfig } from "./BookingModal";
import photo from "../../assets/rajiv-madan.webp";
import { consultation, contactPage } from "../../data/siteData";
import { api, dayIn, fetchSlots, formatMoney, formatTime } from "../../lib/api";

// "Book a consultation with Rajiv Madan" card on the Contact page.
// Clicking any CTA opens the booking popup (BookingModal).
export default function ConsultationSection() {
  const [cfg, setCfg] = useState(fallbackConfig);
  const [next, setNext] = useState([]);
  const [modal, setModal] = useState({ open: false });

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    api("/config")
      .then((c) => setCfg((p) => ({ ...p, ...c })))
      .catch(() => {});
    const to = new Date();
    to.setDate(to.getDate() + 21);
    // First open time on each of the next 3 open days, in the visitor's timezone
    fetchSlots(new Date(), to)
      .then(({ slots }) => {
        const firsts = [];
        for (const s of slots) {
          if (s.status !== "available") continue;
          const date = dayIn(s.start, zone);
          if (!firsts.some((f) => f.date === date)) firsts.push({ date, first: s.start });
        }
        setNext(firsts.slice(0, 3));
      })
      .catch(() => setNext([]));
  }, [modal.open, zone]);

  // Returning from a Stripe redirect: /contact?booking=<token>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("booking");
    if (!token) return;
    setModal({ open: true, resumeToken: token });
    params.delete("booking");
    params.delete("payment_intent");
    params.delete("payment_intent_client_secret");
    params.delete("redirect_status");
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, []);

  const open = (initialDate) => setModal({ open: true, initialDate });
  const price = formatMoney(cfg.priceCents, cfg.currency);

  const stats = [
    { icon: Clock, value: `${cfg.durationMinutes} min`, label: "One-on-one session" },
    { icon: Wallet, value: price, label: `${cfg.currency} per consultation` },
    { icon: Gift, value: `${cfg.freeMinutes} min`, label: "Free to start", gold: true },
    { icon: Sunrise, value: consultation.startsAt, label: "Slots start daily" },
  ];

  return (
    <section id="book-consultation" className="relative pb-16 lg:pb-24">
      <div className="container-x">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-navy-950 shadow-panel ring-1 ring-white/10">
            <div className="bg-dot-grid-light pointer-events-none absolute inset-0 -z-10" />
            <div className="careers-float pointer-events-none absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-brand-500/25 blur-3xl" />
            <div
              className="careers-float pointer-events-none absolute -bottom-32 left-1/4 -z-10 h-72 w-72 rounded-full bg-gold-400/15 blur-3xl"
              style={{ animationDelay: "-3s" }}
            />

            <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
              {/* ===== Portrait ===== */}
              <div className="relative p-5 sm:p-8 lg:p-10 lg:pr-0">
                <div className="group relative mx-auto aspect-[4/5] max-w-sm overflow-hidden rounded-[1.75rem] ring-1 ring-white/15 lg:max-w-none">
                  <img
                    src={photo}
                    alt={`${consultation.host}, ${consultation.hostTitle}`}
                    loading="lazy"
                    className="h-full w-full object-cover object-[40%_30%] transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/30 to-transparent" />

                  {/* Experience badge */}
                  <div className="careers-float absolute left-4 top-4 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/20 backdrop-blur-md">
                    <p className="font-display text-3xl font-extrabold leading-none text-white">
                      {consultation.experience.split(" ")[0]}
                      <span className="text-gold-400">+</span>
                    </p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300">Years of experience</p>
                  </div>

                  {/* Free minutes ribbon */}
                  <div className="absolute left-4 top-[6.25rem] flex items-center sm:left-auto sm:right-4 sm:top-4 gap-1.5 rounded-full bg-gold-400 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-navy-950 shadow-lg shadow-gold-400/30">
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    First {cfg.freeMinutes} min free
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-200 ring-1 ring-brand-400/40">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {consultation.tagline}
                    </span>
                    <p className="mt-3 font-serif text-3xl text-white">{consultation.host}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-300">
                      <Award className="h-4 w-4 text-gold-400" aria-hidden="true" />
                      {consultation.hostTitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* ===== Details + CTA ===== */}
              <div className="p-5 pt-2 sm:p-8 lg:p-12">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-400">{consultation.eyebrow}</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[44px]">
                  {consultation.heading}{" "}
                  <span className="careers-gradient bg-gradient-to-r from-brand-400 via-teal-200 to-gold-400 bg-clip-text text-transparent">
                    {consultation.highlight}
                  </span>
                </h2>
                <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-300">{consultation.text}</p>

                <div className="mt-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {stats.map(({ icon: Icon, value, label, gold }) => (
                    <div
                      key={label}
                      className="group rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:bg-white/10"
                    >
                      <Icon className={`h-5 w-5 transition group-hover:scale-110 ${gold ? "text-gold-400" : "text-brand-400"}`} aria-hidden="true" />
                      <p className="mt-3 font-display text-xl font-extrabold text-white">{value}</p>
                      <p className="text-xs text-slate-400">{label}</p>
                    </div>
                  ))}
                </div>

                <ul className="mt-6 grid gap-2 sm:grid-cols-3">
                  {consultation.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-sm text-slate-300">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-500 text-navy-950">
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                      {perk}
                    </li>
                  ))}
                </ul>

                {next.length > 0 && (
                  <div className="mt-7">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Next available</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {next.map((d) => (
                        <button
                          key={d.date}
                          type="button"
                          onClick={() => open(d.date)}
                          className="group inline-flex items-center gap-2 rounded-full bg-white/[0.06] py-1.5 pl-1.5 pr-3.5 text-sm text-white ring-1 ring-white/10 transition hover:bg-brand-500 hover:text-navy-950 hover:ring-brand-400"
                        >
                          <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-xs font-bold text-brand-200 transition group-hover:bg-navy-950 group-hover:text-brand-400">
                            {new Date(`${d.date}T12:00:00`).toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" })}
                          </span>
                          <span className="font-semibold">{formatTime(d.first, zone)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">We accept</p>
                    <div className="mt-2 flex items-center gap-3">
                      <CardBrands size="h-8 w-12" />
                      <span className="text-xs font-semibold text-slate-300">{consultation.cardTypes}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:items-end">
                    <button
                      type="button"
                      onClick={() => open()}
                      className="careers-shine booking-glow group relative inline-flex items-center justify-between gap-3 overflow-hidden rounded-full bg-brand-500 py-2 pl-6 pr-2 text-base font-extrabold text-navy-950 transition hover:-translate-y-0.5 hover:bg-brand-400"
                    >
                      <span className="flex items-center gap-2">
                        <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                        Book your consultation
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-950 text-brand-400 transition duration-300 group-hover:rotate-[-20deg]">
                        <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
                      </span>
                    </button>
                    <a href={contactPage.phoneHref} className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-brand-400">
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" /> or call {contactPage.phone}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      <BookingModal
        open={modal.open}
        initialDate={modal.initialDate}
        resumeToken={modal.resumeToken}
        onClose={() => setModal({ open: false })}
      />
    </section>
  );
}
