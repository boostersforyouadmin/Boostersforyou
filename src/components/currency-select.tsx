"use client";

import { currencies, type CurrencyCode } from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";

export function CurrencySelect() {
  const { currency, setCurrency } = useCurrency();

  return (
    <label className="shrink-0">
      <span className="sr-only">Currency</span>
      <select
        aria-label="Currency"
        value={currency}
        onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
        className="h-9 max-w-[5.4rem] rounded-lg border border-white/15 bg-[rgba(255,255,255,0.045)] px-1.5 text-[0.7rem] font-bold text-white"
      >
        {currencies.map((item) => (
          <option key={item.code} value={item.code}>
            {item.flag} {item.code}
          </option>
        ))}
      </select>
    </label>
  );
}
