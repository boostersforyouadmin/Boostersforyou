import { formatFromAud } from "@/lib/currency";

/** Formats an AUD base amount in USD. Prefer Price or useCurrency for the visitor's currency. */
export function formatAud(amount: number) {
  return formatFromAud(amount, "USD");
}
