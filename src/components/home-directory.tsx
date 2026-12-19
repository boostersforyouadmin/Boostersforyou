"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { EbayReviewList } from "@/components/ebay-reviews";
import { GameCard } from "@/components/game-card";
import type { GameStat, OfferKind } from "@/lib/buyer-market";
import { gameMatchesQuery } from "@/lib/game-aliases";
import { gamesForCategory, listGameSchemas, supportedCategories, type CategoryId } from "@/lib/game-schemas";
import { realArt } from "@/lib/real-art";

const tabs = [
  { id: "trending", label: "Trending" },
  { id: "boosting", label: "Boosting" },
  { id: "accounts", label: "Accounts" },
  { id: "currency", label: "Currency" },
  { id: "coaching", label: "Coaching" },
] as const;

type TabId = (typeof tabs)[number]["id"];

const categoryLabel: Record<CategoryId, string> = {
  boosting: "Boosting",
  accounts: "Accounts",
  currency: "Currency",
  coaching: "Coaching",
};

const featured = [
  { slug: "world-of-warcraft", line: "Raid Carry · Mythic+ · Gold" },
  { slug: "path-of-exile-2", line: "Currency · Boosting · Accounts" },
  { slug: "valorant", line: "Rank Boost · Accounts · Coaching" },
] as const;

const letters = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

function tabFromParam(value: string | null): TabId {
  if (value === "boosting" || value === "accounts" || value === "currency" || value === "coaching") return value;
  return "trending";
}

export function HomeDirectory() {
  const params = useSearchParams();
  const [tab, setTab] = useState<TabId>(() => tabFromParam(params.get("tab")));
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("All");
  const [stats, setStats] = useState<Record<OfferKind, Record<string, GameStat>> | null>(null);

  useEffect(() => {
    setTab(tabFromParam(params.get("tab")));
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

  const counts = useMemo(
    () => ({
      trending: listGameSchemas().length,
      boosting: gamesForCategory("boosting").length,
      accounts: gamesForCategory("accounts").length,
      currency: gamesForCategory("currency").length,
      coaching: gamesForCategory("coaching").length,
    }),
    [],
  );

  const games = useMemo(() => {
    const source = tab === "trending" ? listGameSchemas() : gamesForCategory(tab);
    const needle = query.trim().toLowerCase();
    return source.filter((game) => {
      const letterOk = letter === "All" || game.name.toUpperCase().startsWith(letter);
      const textOk = needle.length === 0 || game.name.toLowerCase().includes(needle) || gameMatchesQuery(game, needle);
      return letterOk && textOk;
    });
  }, [letter, query, tab]);

  function chooseTab(next: TabId) {
    setTab(next);
    setLetter("All");
    const url = new URL(window.location.href);
    if (next === "trending") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  return (
    <div className="bg-[#0f1115] text-[#f4f7f8]">
      <div className="sticky top-16 z-30 border-b border-white/10 bg-[#0f1115]/95 backdrop-blur md:hidden">
        <label className="mx-auto flex h-12 max-w-7xl items-center gap-2 px-4">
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

      <div className="relative border-b border-white/10">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:overflow-visible [&::-webkit-scrollbar]:hidden">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => chooseTab(item.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ${active ? "bg-[#22d3ee] text-[#041316]" : "border border-white/10 text-[#c5ced6]"}`}
              >
                {item.label}
                <span className={`ml-1.5 text-xs ${active ? "text-[#041316]/70" : "text-[#94a3b8]"}`}>{counts[item.id]}</span>
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#0f1115] to-transparent md:hidden" />
      </div>

      <section className="mx-auto w-full max-w-7xl px-4 pt-4">
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible">
          {featured.map((item) => (
            <FeaturedCard key={item.slug} slug={item.slug} line={item.line} />
          ))}
        </div>
      </section>

      <section id="games" className="mx-auto w-full max-w-7xl scroll-mt-28 px-4 pt-5 pb-8">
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
        {games.length === 0 ? (
          <p className="mt-6 text-sm text-[#c5ced6]">No games match that search.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {games.map((game) => (
              <li key={game.slug} className="min-w-0">
                <GameCard
                  compact
                  slug={game.slug}
                  name={game.name}
                  href={tab === "trending" ? `/games/${game.slug}` : `/games/${game.slug}?tab=${tab}`}
                  primary={cardSubtitle(game.slug, tab, stats)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-6">
        <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-[#171a21] px-4 py-3 text-xs font-semibold text-[#c5ced6] sm:text-sm">
          <li>Escrow Protected</li>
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

      <section className="mx-auto w-full max-w-7xl px-4 pb-10" aria-labelledby="ebay-reviews-heading">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Verified eBay feedback</p>
        <h2 id="ebay-reviews-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-[#f4f7f8]">
          What our clients say
        </h2>
        <div className="mt-5">
          <EbayReviewList featuredOnly />
        </div>
      </section>
    </div>
  );
}

function FeaturedCard({ slug, line }: { slug: string; line: string }) {
  const game = listGameSchemas().find((item) => item.slug === slug);
  const art = realArt(slug);
  const hero = art.hero?.path ?? `/art/${slug}.jpg`;
  const logo = art.logo?.path;
  return (
    <Link href={`/games/${slug}`} className="group relative block h-28 w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 md:h-32 md:w-auto">
      <Image src={hero} alt="" fill sizes="(max-width: 768px) 78vw, 33vw" className="object-cover" />
      <span className="absolute inset-0 bg-gradient-to-r from-[#0f1115] via-[#0f1115]/70 to-[#0f1115]/25" />
      <span className="relative flex h-full items-center gap-3 px-4">
        {logo ? (
          <span className="relative h-12 w-20 shrink-0">
            <Image src={logo} alt="" fill sizes="80px" className="object-contain object-center [filter:drop-shadow(0_0_1px_rgba(244,247,248,0.9))_drop-shadow(0_2px_8px_rgba(0,0,0,0.92))]" />
          </span>
        ) : null}
        <span className="min-w-0">
          <span className="block truncate text-sm font-extrabold text-[#f4f7f8]">{game?.name ?? slug}</span>
          <span className="mt-1 block text-xs text-[#c5ced6]">{line}</span>
        </span>
      </span>
    </Link>
  );
}

function cardSubtitle(slug: string, tab: TabId, stats: Record<OfferKind, Record<string, GameStat>> | null) {
  const kinds: OfferKind[] = tab === "trending" ? ["boosting", "accounts", "currency", "coaching"] : [tab];
  const count = kinds.reduce((sum, kind) => sum + (stats?.[kind]?.[slug]?.count ?? 0), 0);
  if (count > 0) return `${count} ${count === 1 ? "offer" : "offers"}`;
  return supportedCategories(slug)
    .map((category) => categoryLabel[category])
    .join(" · ");
}
