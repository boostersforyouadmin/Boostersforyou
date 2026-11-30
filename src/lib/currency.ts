export const currencyCodes = ["USD", "AUD", "EUR", "GBP", "CAD"] as const;

export type CurrencyCode = (typeof currencyCodes)[number];

export const currencies: Array<{ code: CurrencyCode; flag: string; label: string }> = [
  { code: "USD", flag: "🇺🇸", label: "US dollar" },
  { code: "AUD", flag: "🇦🇺", label: "Australian dollar" },
  { code: "EUR", flag: "🇪🇺", label: "Euro" },
  { code: "GBP", flag: "🇬🇧", label: "British pound" },
  { code: "CAD", flag: "🇨🇦", label: "Canadian dollar" },
];

/**
 * Catalogue, cart, and account prices are stored in AUD.
 * Each value is how many units of that currency equal 1 AUD.
 * TODO: fetch live rates instead of this fixed table.
 */
export const unitsPerAud: Record<CurrencyCode, number> = {
  USD: 0.66,
  AUD: 1,
  EUR: 0.6,
  GBP: 0.51,
  CAD: 0.91,
};

const locales: Record<CurrencyCode, string> = {
  USD: "en-US",
  AUD: "en-AU",
  EUR: "en-IE",
  GBP: "en-GB",
  CAD: "en-CA",
};

export function isCurrency(value: string): value is CurrencyCode {
  return (currencyCodes as readonly string[]).includes(value);
}

export function convertFromAud(amountAud: number, currency: CurrencyCode) {
  return amountAud * unitsPerAud[currency];
}

export function convertFromUsd(amountUsd: number, currency: CurrencyCode) {
  return (amountUsd / unitsPerAud.USD) * unitsPerAud[currency];
}

export function usdToAud(amountUsd: number) {
  return amountUsd / unitsPerAud.USD;
}

export function convertToUsd(amount: number, currency: CurrencyCode) {
  return (amount / unitsPerAud[currency]) * unitsPerAud.USD;
}

const symbolPrefix: Partial<Record<CurrencyCode, string>> = {
  AUD: "A$",
  CAD: "CA$",
};

export function formatMoney(amount: number, currency: CurrencyCode, fractionDigits = 0) {
  const formatted = new Intl.NumberFormat(locales[currency], {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
  const prefix = symbolPrefix[currency];
  return prefix ? formatted.replace("$", prefix) : formatted;
}

export function formatFromAud(amountAud: number, currency: CurrencyCode) {
  return formatMoney(convertFromAud(amountAud, currency), currency);
}

function fractionDigits(amount: number) {
  const abs = Math.abs(amount);
  if (abs === 0 || abs >= 0.01) return 2;
  // Per-unit prices such as a single ruble are far below one cent.
  return Math.min(8, Math.ceil(-Math.log10(abs)) + 2);
}

export function formatFromUsd(amountUsd: number, currency: CurrencyCode) {
  const amount = convertFromUsd(amountUsd, currency);
  return formatMoney(amount, currency, fractionDigits(amount));
}
