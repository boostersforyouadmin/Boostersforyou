"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

import { AccountGameGrid } from "@/components/account-game-grid";
import { GameCatalogue } from "@/components/game-catalogue";
import { HomeTrust } from "@/components/home-trust";
import { SectionCtas } from "@/components/section-ctas";
import { SectionSearch } from "@/components/section-search";
import { SectionTabs } from "@/components/section-tabs";

export function HomeBrowse() {
  const accounts = useSearchParams().get("tab") === "accounts";
  const [query, setQuery] = useState("");

  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-2">
        <SectionTabs active={accounts ? "accounts" : "boosting"} />
        {accounts ? (
          <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Ready to play</p>
        ) : (
          <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Choose your game</p>
        )}
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          {accounts ? (
            <>
              Buy game <span className="text-[#22d3ee]">accounts</span>
            </>
          ) : (
            <>
              Boost your <span className="text-[#22d3ee]">rank</span>
            </>
          )}
        </h1>
        {accounts ? null : (
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">Prices on this site are examples.</p>
        )}
        <SectionSearch value={query} onChange={setQuery} />
        {accounts ? (
          <SectionCtas
            applyHref="/currency/become-a-seller"
            applyLabel="Become a seller"
            dashboardHref="/currency/sell"
            dashboardLabel="Seller dashboard"
          />
        ) : (
          <SectionCtas
            applyHref="/become-a-booster"
            applyLabel="Become a booster"
            dashboardHref="/booster"
            dashboardLabel="Booster dashboard"
          />
        )}
      </section>
      {accounts ? (
        <AccountGameGrid query={query} />
      ) : (
        <>
          <GameCatalogue limit={10} query={query} />
          <HomeTrust />
        </>
      )}
    </>
  );
}
