import { FaCcVisa, FaCcMastercard, FaCcAmex } from "react-icons/fa";

const brands = {
  visa: { Icon: FaCcVisa, label: "Visa", color: "text-[#1a1f71] dark:text-white" },
  mastercard: { Icon: FaCcMastercard, label: "Mastercard", color: "text-[#eb001b]" },
  amex: { Icon: FaCcAmex, label: "American Express", color: "text-[#2e77bc]" },
};

// Accepted card logos. `active` highlights the brand detected from a typed card number.
export default function CardBrands({ list = ["visa", "mastercard", "amex"], active, size = "h-7 w-10", className = "" }) {
  return (
    <ul className={`flex items-center gap-1.5 ${className}`} aria-label="Accepted cards">
      {list.map((key) => {
        const { Icon, label, color } = brands[key];
        const dim = active && active !== key;
        return (
          <li
            key={key}
            title={label}
            className={`flex ${size} items-center justify-center rounded-md bg-white ring-1 ring-slate-200 transition duration-300 dark:bg-navy-950 dark:ring-white/10 ${
              dim ? "opacity-30 grayscale" : active === key ? "scale-110 ring-brand-400" : ""
            }`}
          >
            <Icon className={`h-[70%] w-[80%] ${color}`} aria-hidden="true" />
            <span className="sr-only">{label}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function detectBrand(number) {
  const n = number.replace(/\D/g, "");
  if (/^4/.test(n)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(n)) return "mastercard";
  if (/^3[47]/.test(n)) return "amex";
  return null;
}
