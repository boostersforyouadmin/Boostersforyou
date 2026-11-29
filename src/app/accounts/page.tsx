import type { Metadata } from "next";

import { AccountGameGrid } from "@/components/account-game-grid";
import { SectionTabs } from "@/components/section-tabs";

export const metadata: Metadata = {
  title: "Buy game accounts",
  description: "Example game account listings. Prices are samples.",
};

export default function AccountsPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-2">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Ready to play</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Buy game <span className="text-[#22d3ee]">accounts</span>
        </h1>
        <div className="mt-5">
          <SectionTabs active="accounts" />
        </div>
      </section>
      <AccountGameGrid />
    </>
  );
}
