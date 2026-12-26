export const PRESET_DELIVERY_TIMES = ["Within 15 min", "Within 1 hour", "Within 24 hours", "1–3 days"] as const;

export type DeliveryUnit = "minutes" | "hours" | "days";

export const DELIVERY_UNITS: DeliveryUnit[] = ["minutes", "hours", "days"];

export const DEFAULT_CUSTOM_AMOUNT = 45;
export const DEFAULT_CUSTOM_UNIT: DeliveryUnit = "minutes";

const UNIT_MAX: Record<DeliveryUnit, number> = {
  minutes: 1440,
  hours: 168,
  days: 90,
};

export function isPresetDeliveryTime(value: string | undefined) {
  return PRESET_DELIVERY_TIMES.includes((value ?? "").trim() as (typeof PRESET_DELIVERY_TIMES)[number]);
}

export function formatCustomDeliveryTime(amount: number, unit: DeliveryUnit) {
  if (unit === "minutes") return `Within ${amount} min`;
  if (unit === "hours") return amount === 1 ? "Within 1 hour" : `Within ${amount} hours`;
  return amount === 1 ? "Within 1 day" : `Within ${amount} days`;
}

export function parseCustomAmount(value: string) {
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount < 1) return null;
  return amount;
}

export function customDurationError(amount: string, unit: DeliveryUnit) {
  const parsed = parseCustomAmount(amount);
  if (parsed == null) return "Enter a whole number of at least 1.";
  if (parsed > UNIT_MAX[unit]) {
    if (unit === "minutes") return "Enter 1,440 minutes or fewer.";
    if (unit === "hours") return "Enter 168 hours or fewer.";
    return "Enter 90 days or fewer.";
  }
  return "";
}

export function parseDeliveryTime(value: string | undefined): { kind: "preset"; value: string } | { kind: "custom"; amount: number; unit: DeliveryUnit; value: string } | null {
  const text = (value ?? "").trim();
  if (!text) return null;
  if (isPresetDeliveryTime(text)) return { kind: "preset", value: text };

  const match = text.match(/^(?:within\s+)?(\d+)\s*(mins?|minutes?|hours?|hrs?|days?)$/i);
  if (!match) return null;
  const amount = Number(match[1]);
  const rawUnit = match[2].toLowerCase();
  const unit: DeliveryUnit = rawUnit.startsWith("h") ? "hours" : rawUnit.startsWith("d") ? "days" : "minutes";
  if (customDurationError(String(amount), unit)) return null;
  const formatted = formatCustomDeliveryTime(amount, unit);
  if (isPresetDeliveryTime(formatted)) return { kind: "preset", value: formatted };
  return { kind: "custom", amount, unit, value: formatted };
}

export function normalizeDeliveryTime(value: string | undefined) {
  const parsed = parseDeliveryTime(value);
  return parsed?.value ?? null;
}

export function buyerDeliveryLabel(value: string | undefined, fallback = "Within 24 hours") {
  const text = (value ?? "").trim();
  if (!text) return fallback;
  return normalizeDeliveryTime(text) ?? text;
}
