"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";

import { formatFromAud, isCurrency, type CurrencyCode } from "@/lib/currency";

const storageKey = "bfy-currency";
const changeEvent = "bfy-currency-change";

const CurrencyContext = createContext<{
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  format: (amountAud: number) => string;
} | null>(null);

function readCurrency(): CurrencyCode {
  const saved = localStorage.getItem(storageKey);
  return saved && isCurrency(saved) ? saved : "USD";
}

function subscribe(onStoreChange: () => void) {
  const notify = () => onStoreChange();
  window.addEventListener("storage", notify);
  window.addEventListener(changeEvent, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changeEvent, notify);
  };
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const currency = useSyncExternalStore(subscribe, readCurrency, () => "USD" as CurrencyCode);

  const value = useMemo(
    () => ({
      currency,
      setCurrency: (next: CurrencyCode) => {
        localStorage.setItem(storageKey, next);
        window.dispatchEvent(new Event(changeEvent));
      },
      format: (amountAud: number) => formatFromAud(amountAud, currency),
    }),
    [currency],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useCurrency must be used inside CurrencyProvider");
  return value;
}
