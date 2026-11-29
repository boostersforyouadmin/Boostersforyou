"use client";

import Link from "next/link";
import { useState } from "react";

import { CurrencyGrid } from "@/components/currency-market";
import { SectionSearch } from "@/components/section-search";
import { type CurrencyGame } from "@/lib/currency-market";

export function CurrencyBrowser({ games }: { games: CurrencyGame[] }) {
  const [query, setQuery] = useState("");

  return (
    <>
      <SectionSearch value={query} onChange={setQuery} />
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/currency/sell" className="inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Seller dashboard</Link>
        <Link href="/currency/become-a-seller" className="inline-flex h-11 items-center rounded-xl border border-[#22d3ee]/70 px-4 text-sm font-bold text-[#22d3ee]">Become a seller</Link>
      </div>
      <CurrencyGrid games={games} query={query} />
    </>
  );
}
