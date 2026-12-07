import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Lock, CreditCard, Landmark, ShieldCheck, FlaskConical, Gift } from "lucide-react";
import CardBrands, { detectBrand } from "./CardBrands";
import { Input, Select } from "./fields";
import { StepFooter, PrimaryButton } from "./TimeStep";
import { HoldTimer } from "./SummaryPanel";
import { api, formatMoney } from "../../lib/api";
import { loadStripe } from "../../lib/stripe";
import { consultation } from "../../data/siteData";

const COUNTRIES = [
  ["CA", "Canada"],
  ["US", "United States"],
  ["IN", "India"],
  ["GB", "United Kingdom"],
  ["AE", "United Arab Emirates"],
  ["AU", "Australia"],
];
const PROVINCES = [
  "Alberta",
  "British Columbia",
  "Manitoba",
  "New Brunswick",
  "Newfoundland and Labrador",
  "Northwest Territories",
  "Nova Scotia",
  "Nunavut",
  "Ontario",
  "Prince Edward Island",
  "Quebec",
  "Saskatchewan",
  "Yukon",
];

const digits = (s) => s.replace(/\D/g, "");

function luhn(num) {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (dbl && (d *= 2) > 9) d -= 9;
    sum += d;
    dbl = !dbl;
  }
  return num.length >= 13 && sum % 10 === 0;
}

function formatCard(value) {
  const d = digits(value).slice(0, 19);
  if (detectBrand(d) === "amex") return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(" ");
  return d.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value) {
  const d = digits(value).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
}

function validateCard(card) {
  const e = {};
  const num = digits(card.number);
  if (!luhn(num)) e.number = "Please enter a valid card number.";
  const [mm, yy] = digits(card.expiry).match(/.{1,2}/g) || [];
  const exp = mm && yy ? new Date(2000 + Number(yy), Number(mm), 0, 23, 59) : null;
  if (!exp || Number(mm) < 1 || Number(mm) > 12 || exp < new Date()) e.expiry = "Enter a valid expiry date.";
  const cvcLen = detectBrand(num) === "amex" ? 4 : 3;
  if (digits(card.cvc).length !== cvcLen) e.cvc = `Enter the ${cvcLen}-digit security code.`;
  if (!card.name.trim()) e.name = "Enter the name on the card.";
  return e;
}

function validateBilling(b) {
  const e = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())) e.email = "Enter a valid email.";
  if (!b.street.trim()) e.street = "Enter your street address.";
  if (!b.city.trim()) e.city = "Enter your city.";
  if (!b.province.trim()) e.province = "Select your province or state.";
  if (!b.postalCode.trim()) e.postalCode = "Enter your postal code.";
  return e;
}

export default function PaymentStep({ cfg, booking, details, payment, remaining, onBack, onPaid, onError }) {
  const [method, setMethod] = useState("credit");
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", name: `${details.firstName} ${details.lastName}`.trim() });
  const [billing, setBilling] = useState({ email: details.email, street: "", country: "CA", province: "Ontario", city: "", postalCode: "" });
  const [errors, setErrors] = useState({});
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState("");
  const [stripeReady, setStripeReady] = useState(false);
  const stripeRef = useRef(null);
  const elementsRef = useRef(null);
  const mountRef = useRef(null);

  const isStripe = payment?.mode === "stripe";
  const amount = formatMoney(booking.amountCents, booking.currency);
  const brand = detectBrand(card.number);

  // Mount Stripe's secure Payment Element (card details never touch our server)
  useEffect(() => {
    if (!isStripe) return;
    let element;
    let cancelled = false;
    loadStripe(payment.publishableKey)
      .then((stripe) => {
        if (cancelled) return;
        const dark = document.documentElement.classList.contains("dark");
        const elements = stripe.elements({
          clientSecret: payment.clientSecret,
          appearance: {
            theme: dark ? "night" : "stripe",
            variables: { colorPrimary: "#14b8a6", borderRadius: "12px", fontFamily: "Inter, system-ui, sans-serif" },
          },
        });
        element = elements.create("payment", {
          layout: "tabs",
          fields: { billingDetails: { name: "auto", email: "never", phone: "never", address: "never" } },
        });
        element.mount(mountRef.current);
        element.on("ready", () => setStripeReady(true));
        stripeRef.current = stripe;
        elementsRef.current = elements;
      })
      .catch((e) => setMessage(e.message));
    return () => {
      cancelled = true;
      element?.destroy();
    };
  }, [isStripe, payment]);

  const setB = (name) => ({
    value: billing[name],
    error: errors[name],
    onChange: (e) => {
      setBilling((b) => ({ ...b, [name]: e.target.value }));
      setErrors((er) => ({ ...er, [name]: undefined }));
    },
  });
  const setC = (name, fmt = (v) => v) => ({
    value: card[name],
    error: errors[`card_${name}`],
    onChange: (e) => {
      setCard((c) => ({ ...c, [name]: fmt(e.target.value) }));
      setErrors((er) => ({ ...er, [`card_${name}`]: undefined }));
    },
  });

  const pay = async () => {
    setMessage("");
    const found = validateBilling(billing);
    if (!isStripe) {
      for (const [k, v] of Object.entries(validateCard(card))) found[`card_${k}`] = v;
    }
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage("Please check the highlighted fields.");
      return;
    }

    const countryName = COUNTRIES.find(([c]) => c === billing.country)?.[1] || billing.country;
    const billingBody = {
      name: isStripe ? `${details.firstName} ${details.lastName}` : card.name,
      street: billing.street,
      city: billing.city,
      province: billing.province,
      postalCode: billing.postalCode,
      country: countryName,
    };

    setPaying(true);
    try {
      if (isStripe) {
        const { error } = await stripeRef.current.confirmPayment({
          elements: elementsRef.current,
          redirect: "if_required",
          confirmParams: {
            return_url: payment.returnUrl,
            payment_method_data: {
              billing_details: {
                email: billing.email,
                phone: details.phone,
                address: {
                  line1: billing.street,
                  city: billing.city,
                  state: billing.province,
                  postal_code: billing.postalCode,
                  country: billing.country,
                },
              },
            },
          },
        });
        if (error) {
          setMessage(error.message || "Your card was not charged. Please try again.");
          return;
        }
      }
      // Demo mode: card numbers are validated in the browser only and never sent anywhere
      const result = await api(`/bookings/${booking.token}/confirm`, { method: "POST", body: { billing: billingBody } });
      onPaid(result);
    } catch (err) {
      if (!onError(err)) setMessage(err.message);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-xl overflow-hidden rounded-3xl bg-white shadow-panel ring-1 ring-slate-200/80 dark:bg-navy-800 dark:ring-white/10">
          {/* Header bar */}
          <div className="careers-gradient flex items-center gap-3 bg-gradient-to-r from-navy-900 via-navy-800 to-brand-700 px-5 py-4 text-white">
            <Lock className="h-5 w-5 shrink-0 text-brand-200" aria-hidden="true" />
            <p className="truncate font-display text-base font-extrabold sm:text-lg">Payment to {consultation.firm}</p>
          </div>

          {/* Amount */}
          <div className="bg-brand-50/70 px-5 py-5 dark:bg-brand-500/[0.07] sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Total amount due</p>
                <p className="mt-1 font-display text-4xl font-extrabold tracking-tight text-navy-900 dark:text-white">
                  {amount} <span className="text-xl text-slate-500 dark:text-slate-400">{booking.currency}</span>
                </p>
              </div>
              {cfg.freeMinutes > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400/15 px-3 py-1.5 text-xs font-bold text-gold-500 ring-1 ring-gold-400/40 dark:text-gold-400">
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" /> First {cfg.freeMinutes} min free
                </span>
              )}
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              Consultation payment for {cfg.durationMinutes} minute consultation with {consultation.host}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-brand-200/60 pt-4 text-sm text-slate-600 dark:border-white/10 dark:text-slate-300">
              Payment must be submitted within <HoldTimer remaining={remaining} className="!bg-navy-900 !text-white dark:!bg-white/10" /> to keep this
              time.
            </div>
          </div>

          <div className="space-y-5 px-5 py-6 sm:px-6">
            {payment?.mode === "demo" && (
              <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-400/30">
                <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                Test mode: no card is charged and card numbers are never sent. Live Stripe checkout switches on once the payment keys are added.
              </p>
            )}

            {/* Card type */}
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Card type">
              {[
                { key: "credit", label: "Credit card", Icon: CreditCard },
                { key: "debit", label: "Debit card", Icon: Landmark },
              ].map(({ key, label, Icon }) => {
                const active = method === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setMethod(key)}
                    className={`flex flex-col items-start gap-2 rounded-2xl p-3.5 text-left transition duration-200 ${
                      active
                        ? "bg-brand-50 ring-2 ring-brand-500 dark:bg-brand-500/10"
                        : "bg-white ring-1 ring-slate-200 hover:ring-slate-300 dark:bg-navy-950/60 dark:ring-white/10"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${active ? "text-brand-600 dark:text-brand-400" : "text-slate-400"}`} aria-hidden="true" />
                    <span className={`text-sm font-bold ${active ? "text-brand-700 dark:text-brand-200" : "text-slate-600 dark:text-slate-300"}`}>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">We accept {consultation.cardTypes.toLowerCase()}</span>
              <CardBrands active={isStripe ? null : brand} />
            </div>

            {isStripe ? (
              <div>
                <div ref={mountRef} />
                {!stripeReady && <div className="h-36 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />}
              </div>
            ) : (
              <div className="space-y-4">
                <Input
                  id="bk-card"
                  label={`${method === "debit" ? "Debit" : "Credit"} card number`}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="1234 1234 1234 1234"
                  {...setC("number", formatCard)}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input id="bk-exp" label="Expiry date" inputMode="numeric" autoComplete="off" placeholder="MM / YY" {...setC("expiry", formatExpiry)} />
                  <Input
                    id="bk-cvc"
                    label="Security code"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={brand === "amex" ? "4 digits" : "3 digits"}
                    {...setC("cvc", (v) => digits(v).slice(0, 4))}
                  />
                </div>
                <Input id="bk-cname" label="Name on card" autoComplete="off" {...setC("name")} />
              </div>
            )}

            {/* Billing */}
            <div className="border-t border-slate-200/80 pt-5 dark:border-white/10">
              <h4 className="font-display text-xl font-extrabold text-navy-900 dark:text-white">Billing information</h4>
              <div className="mt-4 space-y-4">
                <Input id="bk-bemail" type="email" label="Email" autoComplete="email" hint="Payment confirmation will be sent to this email" {...setB("email")} />
                <Input id="bk-street" label="Street address" autoComplete="street-address" {...setB("street")} />
                <div className="grid grid-cols-2 gap-4">
                  <Select
                    id="bk-country"
                    label="Country"
                    value={billing.country}
                    onChange={(e) => setBilling((b) => ({ ...b, country: e.target.value, province: e.target.value === "CA" ? "Ontario" : "" }))}
                  >
                    {COUNTRIES.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </Select>
                  {billing.country === "CA" ? (
                    <Select id="bk-prov" label="Province" {...setB("province")}>
                      <option value="">Province</option>
                      {PROVINCES.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </Select>
                  ) : (
                    <Input id="bk-prov" label="State / Province" autoComplete="address-level1" {...setB("province")} />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Input id="bk-city" label="City" autoComplete="address-level2" {...setB("city")} />
                  <Input id="bk-postal" label="Zip / Postal code" autoComplete="postal-code" {...setB("postalCode")} />
                </div>
              </div>
            </div>

            {message && (
              <p role="alert" className="contact-shake rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
                {message}
              </p>
            )}

            <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              Payments are encrypted and processed securely. We never store your card details.
            </p>
          </div>
        </div>
      </div>

      <StepFooter>
        <button
          type="button"
          onClick={onBack}
          disabled={paying}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <PrimaryButton onClick={pay} busy={paying} disabled={paying || (isStripe && !stripeReady)} icon={Lock}>
          Pay {amount}
        </PrimaryButton>
      </StepFooter>
    </div>
  );
}
