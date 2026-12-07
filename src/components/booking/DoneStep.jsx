import { CircleCheck, CalendarPlus, Clock3, Hourglass, Phone, Video, Building2 } from "lucide-react";
import { consultation, contactPage } from "../../data/siteData";
import { formatDate, formatMoney, formatTime } from "../../lib/api";

const meeting = Object.fromEntries(consultation.meetingTypes.map((t) => [t.value, t]));
const meetingIcons = { in_person: Building2, phone: Phone, video: Video };

function icsDate(iso) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function downloadIcs(booking) {
  const type = meeting[booking.meetingType]?.label || "Consultation";
  const location = booking.meetingType === "in_person" ? contactPage.address.query : type;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Rajiv Madan CPA//Booking//EN",
    "BEGIN:VEVENT",
    `UID:${booking.token}@rajivmadan.ca`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(booking.start)}`,
    `DTEND:${icsDate(booking.end)}`,
    `SUMMARY:${consultation.title} with ${consultation.host} (${type})`,
    `LOCATION:${location.replace(/,/g, "\\,")}`,
    `DESCRIPTION:Booking reference ${booking.token.slice(0, 8).toUpperCase()}. Questions? Call ${contactPage.phone}.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "rajiv-madan-consultation.ics";
  a.click();
  URL.revokeObjectURL(url);
}

export default function DoneStep({ booking, timezone, onClose }) {
  const processing = booking.status === "processing";
  const Icon = meetingIcons[booking.meetingType] || Building2;

  return (
    <div className="contact-pop flex flex-col items-center px-5 py-10 text-center sm:px-10 sm:py-14">
      <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-400 dark:ring-brand-500/30">
        <span className="contact-ring absolute inset-0 rounded-full ring-2 ring-brand-400" />
        {processing ? <Hourglass className="h-9 w-9" strokeWidth={1.75} /> : <CircleCheck className="h-10 w-10" strokeWidth={1.75} />}
      </span>
      <h3 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white">
        {processing ? "Payment processing" : "You're booked!"}
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        {processing
          ? "Your bank is still confirming the payment. Your time stays reserved and the booking confirms automatically once it clears."
          : `Your ${consultation.title} with ${consultation.host} is confirmed. We'll use ${booking.email} and ${booking.phone} if we need to reach you.`}
      </p>

      <div className="mt-8 w-full max-w-md overflow-hidden rounded-3xl bg-white text-left shadow-panel ring-1 ring-slate-200/80 dark:bg-navy-800 dark:ring-white/10">
        <div className="flex items-center justify-between bg-navy-950 px-5 py-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Reference</span>
          <span className="font-mono text-sm font-bold tracking-wider text-brand-400">{booking.token.slice(0, 8).toUpperCase()}</span>
        </div>
        <dl className="divide-y divide-slate-100 dark:divide-white/5">
          <div className="flex items-center gap-3 px-5 py-3.5">
            <Clock3 className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <div>
              <dt className="sr-only">When</dt>
              <dd className="text-sm font-bold text-navy-900 dark:text-white">{formatDate(booking.start, timezone)}</dd>
              <dd className="text-sm text-slate-500 dark:text-slate-400">
                {formatTime(booking.start, timezone)} - {formatTime(booking.end, timezone)} ({timezone.replace(/_/g, " ")})
              </dd>
            </div>
          </div>
          <div className="flex items-center gap-3 px-5 py-3.5">
            <Icon className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <div>
              <dt className="sr-only">Format</dt>
              <dd className="text-sm font-bold text-navy-900 dark:text-white">{meeting[booking.meetingType]?.label}</dd>
              <dd className="text-sm text-slate-500 dark:text-slate-400">
                {booking.meetingType === "in_person" ? contactPage.address.lines.slice(0, 2).join(", ") : meeting[booking.meetingType]?.hint}
              </dd>
            </div>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <dt className="text-sm text-slate-500 dark:text-slate-400">{processing ? "Amount" : "Paid"}</dt>
            <dd className="font-display text-lg font-extrabold text-navy-900 dark:text-white">
              {formatMoney(booking.amountCents, booking.currency)} {booking.currency}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => downloadIcs(booking)}
          className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-5 py-3 text-sm font-bold text-navy-950 transition hover:-translate-y-0.5 hover:bg-brand-400"
        >
          <CalendarPlus className="h-4 w-4" /> Add to calendar
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-5 py-3 text-sm font-semibold text-navy-900 ring-1 ring-slate-200 transition hover:bg-surface dark:text-white dark:ring-white/15 dark:hover:bg-white/5"
        >
          Done
        </button>
      </div>
      <p className="mt-6 text-xs text-slate-400">
        Need to reschedule? Call{" "}
        <a href={contactPage.phoneHref} className="font-semibold text-brand-700 hover:underline dark:text-brand-400">
          {contactPage.phone}
        </a>
      </p>
    </div>
  );
}
