"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { GameCard } from "@/components/game-card";
import { HomeLower } from "@/components/home-lower";
import type { GameStat, OfferKind } from "@/lib/buyer-market";
import { gameMatchesQuery } from "@/lib/game-aliases";
import { gameCardLine } from "@/lib/game-card-copy";
import { listGameSchemas } from "@/lib/game-schemas";
import { realArt } from "@/lib/real-art";

const featured = [
  { slug: "world-of-warcraft", line: "Raid Carry · Mythic+ · Gold" },
  { slug: "path-of-exile-2", line: "Currency · Boosting · Accounts" },
  { slug: "valorant", line: "Rank Boost · Accounts · Coaching" },
] as const;

const letters = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

export function HomeDirectory() {
  const params = useSearchParams();
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [letter, setLetter] = useState("All");
  const [stats, setStats] = useState<Record<OfferKind, Record<string, GameStat>> | null>(null);
  const gameCount = listGameSchemas().length;

  useEffect(() => {
    const nextQuery = params.get("q");
    if (nextQuery != null) setQuery(nextQuery);
  }, [params]);

  useEffect(() => {
    if (params.get("focus") !== "search") return;
    const inputs = [...document.querySelectorAll<HTMLInputElement>("[data-home-search]")];
    inputs.find((input) => input.offsetParent !== null)?.focus();
  }, [params]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/market?stats=sections")
      .then(async (response) => {
        const body = (await response.json()) as Record<OfferKind, Record<string, GameStat>>;
        if (!cancelled && response.ok) setStats(body);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const games = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return listGameSchemas().filter((game) => {
      const letterOk = letter === "All" || game.name.toUpperCase().startsWith(letter);
      const textOk = needle.length === 0 || game.name.toLowerCase().includes(needle) || gameMatchesQuery(game, needle);
      return letterOk && textOk;
    });
  }, [letter, query]);

  return (
    <div className="bg-transparent text-[#f4f7f8]">
      <div className="sticky top-16 z-30 border-b border-white/10 bg-[#0f1115]/95 backdrop-blur md:hidden">
        <label className="site-shell flex h-12 items-center gap-2">
          <Search className="size-4 shrink-0 text-[#94a3b8]" aria-hidden="true" />
          <input
            data-home-search
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search games"
            className="h-10 w-full bg-transparent text-sm text-[#f4f7f8] outline-none placeholder:text-[#94a3b8]"
          />
        </label>
      </div>

      <section className="site-shell pt-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#f4f7f8]">Popular games</h2>
        <p className="mt-1 text-sm text-[#c5ced6]">The most-requested games on Boostersforyou right now</p>
        <div className="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
          {featured.map((item) => (
            <FeaturedCard key={item.slug} slug={item.slug} line={item.line} />
          ))}
        </div>
      </section>

      <section id="games" className="site-shell scroll-mt-28 pt-8 pb-8">
        <div className="mb-3 hidden md:block">
          <label className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-[#171a21] px-3">
            <Search className="size-4 text-[#94a3b8]" aria-hidden="true" />
            <input
              data-home-search
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search games"
              className="h-10 w-full bg-transparent text-sm text-[#f4f7f8] outline-none placeholder:text-[#94a3b8]"
            />
          </label>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {letters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setLetter(item)}
              className={`grid h-8 min-w-8 shrink-0 place-items-center rounded-lg px-2 text-xs font-bold ${letter === item ? "bg-[#22d3ee] text-[#041316]" : "text-[#c5ced6]"}`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="mt-5">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#f4f7f8]">All games</h2>
          <p className="mt-1 text-sm text-[#c5ced6]">{gameCount} games · browse every game and compare live seller offers</p>
        </div>
        {games.length === 0 ? (
          <p className="mt-6 text-sm text-[#c5ced6]">No games match that search.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {games.map((game) => (
              <li key={game.slug} className="min-w-0">
                <GameCard
                  compact
                  slug={game.slug}
                  name={game.name}
                  href={`/games/${game.slug}`}
                  primary={gameCardLine(game.slug)}
                  offerCount={offerCount(game.slug, stats)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="site-shell pb-6">
        <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-[#171a21] px-4 py-3 text-xs font-semibold text-[#c5ced6] sm:text-sm">
          <li>Buyer Protection</li>
          <li aria-hidden="true" className="text-[#94a3b8]">
            ·
          </li>
          <li>7-Day Account Hold</li>
          <li aria-hidden="true" className="text-[#94a3b8]">
            ·
          </li>
          <li>Native Buyer–Seller Chat</li>
        </ul>
      </section>

      <HomeLower />
    </div>
  );
}

function FeaturedCard({ slug, line }: { slug: string; line: string }) {
  const game = listGameSchemas().find((item) => item.slug === slug);
  const art = realArt(slug);
  const hero = art.hero?.path ?? `/art/${slug}.jpg`;
  const logo = art.logo?.path;
  const wow = slug === "world-of-warcraft";
  return (
    <Link href={`/games/${slug}`} className="group relative block h-28 w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 md:h-32 md:w-auto">
      <Image src={hero} alt="" fill sizes="(max-width: 768px) 78vw, 33vw" className="object-cover" />
      <span className="absolute inset-0 bg-gradient-to-r from-[#0f1115] via-[#0f1115]/70 to-[#0f1115]/25" />
      <span className="relative flex h-full items-center gap-3 px-4">
        {logo ? (
          <span className="relative h-12 w-20 shrink-0">
            <Image src={logo} alt="" fill sizes="80px" className={`object-contain object-center ${wow ? "" : "drop-shadow-[0_2px_8px_rgba(0,0,0,0.92)]"}`} />
          </span>
        ) : null}
        <span className="min-w-0">
          <span className="block text-sm font-extrabold leading-snug text-[#f4f7f8]">{game?.name ?? slug}</span>
          <span className="mt-1 block text-xs text-[#c5ced6]">{line}</span>
        </span>
      </span>
    </Link>
  );
}

function offerCount(slug: string, stats: Record<OfferKind, Record<string, GameStat>> | null) {
  const kinds: OfferKind[] = ["boosting", "accounts", "currency", "coaching"];
  return kinds.reduce((sum, kind) => sum + (stats?.[kind]?.[slug]?.count ?? 0), 0);
}
