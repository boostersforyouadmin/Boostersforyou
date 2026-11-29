"use client";

import { useState } from "react";

import { GameCatalogue } from "@/components/game-catalogue";
import { SectionSearch } from "@/components/section-search";

export function GamesBrowser() {
  const [query, setQuery] = useState("");

  return (
    <>
      <div className="mx-auto w-full max-w-7xl px-4">
        <SectionSearch value={query} onChange={setQuery} />
      </div>
      <GameCatalogue query={query} />
    </>
  );
}
