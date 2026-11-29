"use client";

import { formatFromUsd } from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";

export function Price({ aud, usd }: { aud?: number; usd?: number }) {
  const { currency, format } = useCurrency();
  return <>{usd != null ? formatFromUsd(usd, currency) : format(aud ?? 0)}</>;
}
