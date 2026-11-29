"use client";

import { useSearchParams } from "next/navigation";

import { AccountGameGrid } from "@/components/account-game-grid";
import { GameCatalogue } from "@/components/game-catalogue";
import { HomeTrust } from "@/components/home-trust";
import { SectionTabs } from "@/components/section-tabs";

export function HomeBrowse() {
  const accounts = useSearchParams().get("tab") === "accounts";

  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-2">
        {accounts ? (
          <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Ready to play</p>
        ) : (
          <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Choose your game</p>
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
        <div className="mt-5">
          <SectionTabs active={accounts ? "accounts" : "boosting"} />
        </div>
      </section>
      {accounts ? (
        <AccountGameGrid />
      ) : (
        <>
          <GameCatalogue limit={10} />
          <HomeTrust />
        </>
      )}
    </>
  );
}
