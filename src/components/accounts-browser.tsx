"use client";

import { useState } from "react";

import { AccountGameGrid } from "@/components/account-game-grid";
import { SectionSearch } from "@/components/section-search";

export function AccountsBrowser() {
  const [query, setQuery] = useState("");

  return (
    <>
      <div className="mx-auto w-full max-w-7xl px-4">
        <SectionSearch value={query} onChange={setQuery} />
      </div>
      <AccountGameGrid query={query} />
    </>
  );
}
