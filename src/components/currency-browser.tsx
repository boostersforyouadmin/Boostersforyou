"use client";

import { useState } from "react";

import { CurrencyGrid } from "@/components/currency-market";
import { SectionCtas } from "@/components/section-ctas";
import { SectionSearch } from "@/components/section-search";
import { type CurrencyGame } from "@/lib/currency-market";

export function CurrencyBrowser({ games }: { games: CurrencyGame[] }) {
  const [query, setQuery] = useState("");

  return (
    <>
      <SectionSearch value={query} onChange={setQuery} />
      <SectionCtas
        applyHref="/currency/become-a-seller"
        applyLabel="Become a seller"
        dashboardHref="/currency/sell"
        dashboardLabel="Seller dashboard"
      />
      <CurrencyGrid games={games} query={query} />
    </>
  );
}
