"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { SectionSearch } from "@/components/section-search";
import { coachingGames } from "@/lib/coaching";

export function CoachingBrowser() {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const games = coachingGames.filter((game) => needle.length === 0 || game.name.toLowerCase().includes(needle));

  return (
    <>
      <SectionSearch value={query} onChange={setQuery} />
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/coaching/apply" className="inline-flex h-11 items-center rounded-xl border border-[#22d3ee]/70 px-4 text-sm font-bold text-[#22d3ee]">Apply to coach</Link>
        <Link href="/coaching/desk" className="inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Coach dashboard</Link>
      </div>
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
