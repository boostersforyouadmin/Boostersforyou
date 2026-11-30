"use client";

import { useState } from "react";

import { GameCatalogue } from "@/components/game-catalogue";
import { SectionCtas } from "@/components/section-ctas";
import { SectionSearch } from "@/components/section-search";

export function GamesBrowser() {
  const [query, setQuery] = useState("");

  return (
    <>
      <div className="mx-auto w-full max-w-7xl px-4">
        <SectionSearch value={query} onChange={setQuery} />
        <SectionCtas
          applyHref="/apply?role=booster"
          applyLabel="Become a booster"
          dashboardHref="/booster"
          dashboardLabel="Booster dashboard"
        />
      </div>
      <GameCatalogue query={query} />
    </>
  );
}
