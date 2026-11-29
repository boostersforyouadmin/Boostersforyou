import type { Metadata } from "next";
import Link from "next/link";

import { CurrencyGrid } from "@/components/currency-market";
import { listCurrencyGames } from "@/lib/currency-market";

export const metadata: Metadata = {
  title: "Currency",
  description: "Seller listings for in-game currency. The site holds payment until delivery is confirmed.",
};

export default function CurrencyPage() {
  return (
    <article className="mx-auto w-full max-w-7xl px-4 pt-5 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Person to person</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Currency</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#c5ced6] sm:text-base">Approved sellers list their own prices. Payment is held until you confirm delivery.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/currency/sell" className="inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Seller dashboard</Link>
          <Link href="/currency/become-a-seller" className="inline-flex h-11 items-center rounded-xl border border-[#22d3ee]/70 px-4 text-sm font-bold text-[#22d3ee]">Become a seller</Link>
        </div>
      </div>
      <CurrencyGrid games={listCurrencyGames()} />
    </article>
  );
}
