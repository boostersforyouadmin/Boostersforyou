"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { SectionCtas } from "@/components/section-ctas";
import { SectionSearch } from "@/components/section-search";
import { coachingGames } from "@/lib/coaching";

export function CoachingBrowser() {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const games = coachingGames.filter((game) => needle.length === 0 || game.name.toLowerCase().includes(needle));

  return (
    <>
      <SectionSearch value={query} onChange={setQuery} />
      <SectionCtas
        applyHref="/apply?role=coach"
        applyLabel="Become a coach"
        dashboardHref="/coaching/desk"
        dashboardLabel="Coach dashboard"
      />
      {games.length === 0 ? <p className="mt-6 text-sm text-[#c5ced6]">No games match that search.</p> : null}
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {games.map((game) => (
          <li key={game.slug}>
            <Link href={`/coaching/${game.slug}`} className="block overflow-hidden rounded-2xl border border-white/10 bg-[#171a21]">
              <span className="relative block aspect-[16/10] bg-[#0f1115]">
                {game.art ? <Image src={game.art} alt="" fill sizes="(max-width: 768px) 46vw, 22vw" className="object-cover brightness-75" /> : null}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f1115] via-[#0f1115]/15 to-transparent" />
              </span>
              <span className="block px-3 py-3 font-bold text-white">{game.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
