"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { GameCard } from "@/components/game-card";
import { games, genres } from "@/lib/catalog";

export function GameCatalogue({
  limit,
  showAllHref = "/games",
}: {
  limit?: number;
  showAllHref?: string;
}) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...games].sort((a, b) => a.name.localeCompare(b.name, "en")).filter((game) => {
      const genreOk = genre === "All" || game.genre === genre;
      const text = `${game.name} ${game.genre}`.toLowerCase();
      return genreOk && (needle.length === 0 || text.includes(needle));
    });
  }, [query, genre]);
  const narrowed = query.trim().length > 0 || genre !== "All";
  const visible = !limit || narrowed ? list : list.slice(0, limit);
  const hidden = list.length - visible.length;

  return (
    <section id="games" className="scroll-mt-24 mx-auto w-full max-w-7xl px-4 py-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search games"
          aria-label="Search games"
          className="h-11 flex-1 rounded-2xl border border-border bg-[#171a21] px-4 text-sm text-foreground"
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          {genres().map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setGenre(item)}
              className={`shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${item === genre ? "bg-[#22d3ee] text-[#041316]" : "border border-white/15 text-foreground"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {visible.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No games match that search.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((game) => (
            <li key={game.slug}>
              <GameCard slug={game.slug} name={game.name} />
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 ? (
        <Link
          href={showAllHref}
          className="relative z-40 mt-4 flex h-12 w-full items-center justify-center rounded-2xl border border-white/10 bg-[#171a21] font-semibold"
        >
          Show all {list.length} games
        </Link>
      ) : null}
    </section>
  );
}
