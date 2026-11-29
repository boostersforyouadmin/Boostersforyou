import type { Metadata } from "next";

import { CurrencyBrowser } from "@/components/currency-browser";
import { SectionTabs } from "@/components/section-tabs";
import { listCurrencyGames } from "@/lib/currency-market";

export const metadata: Metadata = {
  title: "Currency",
  description: "Seller listings for in-game currency. The site holds payment until delivery is confirmed.",
};

export default function CurrencyPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-24">
        <SectionTabs active="currency" />
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Person to person</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Currency</h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          Approved sellers list their own prices. Payment is held until you confirm delivery.
        </p>
        <CurrencyBrowser games={listCurrencyGames()} />
      </section>
    </>
  );
}
