"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { GameCard } from "@/components/game-card";
import { Price } from "@/components/price";
import { SectionCtas } from "@/components/section-ctas";
import { SectionSearch } from "@/components/section-search";
import { ScrollFade } from "@/components/scroll-fade";
import { SectionTabs } from "@/components/section-tabs";
import { games, genres } from "@/lib/catalog";
import { supportsCategory } from "@/lib/game-schemas";
import { gameMatchesQuery } from "@/lib/game-aliases";
import type { GameStat, OfferKind } from "@/lib/buyer-market";

const copy: Record<
  OfferKind,
  {
    eyebrow: string;
    title: string;
    accent: string | null;
    description: string;
    applyHref: string;
    applyLabel: string;
    dashboardHref: string;
    dashboardLabel: string;
  }
> = {
  boosting: {
    eyebrow: "Choose your game",
    title: "Boost your",
    accent: "rank",
    description: "Seller listings set the price. Open a game to see what is posted.",
    applyHref: "/become-a-seller",
    applyLabel: "Become a Seller",
    dashboardHref: "/seller",
    dashboardLabel: "Seller Desk",
  },
  accounts: {
    eyebrow: "Ready to play",
    title: "Buy game",
    accent: "accounts",
    description: "Approved sellers list accounts. Payment is held until you confirm delivery.",
    applyHref: "/become-a-seller",
    applyLabel: "Become a Seller",
    dashboardHref: "/seller",
    dashboardLabel: "Seller Desk",
  },
  currency: {
    eyebrow: "Person to person",
    title: "Currency",
    accent: null,
    description: "Approved sellers list their own prices. Payment is held until you confirm delivery.",
    applyHref: "/become-a-seller",
    applyLabel: "Become a Seller",
    dashboardHref: "/seller",
    dashboardLabel: "Seller Desk",
  },
  coaching: {
    eyebrow: "Approved coaches",
    title: "Coaching",
    accent: null,
    description: "Pick a game, then book a session with an approved coach. Payment is held until you confirm the session, or for 24 hours after it is marked delivered.",
    applyHref: "/become-a-seller",
    applyLabel: "Become a Seller",
    dashboardHref: "/seller",
    dashboardLabel: "Seller Desk",
  },
};

function gameHref(section: OfferKind, slug: string) {
  if (section === "boosting") return `/games/${slug}`;
  return `/games/${slug}?tab=${section}`;
}

function statLines(section: OfferKind, stat: GameStat | undefined, ready: boolean): { primary: ReactNode; secondary: ReactNode } {
  if (!ready) return { primary: "\u00a0", secondary: "\u00a0" };
  if (!stat || stat.count < 1 || stat.fromUsd == null) return { primary: "No offers yet", secondary: "\u00a0" };
  const count = stat.count;
  const noun =
    section === "accounts" ? (count === 1 ? "account" : "accounts") : section === "coaching" ? (count === 1 ? "session" : "sessions") : count === 1 ? "offer" : "offers";
  return {
    primary: `${count} ${noun}`,
    secondary: (
      <>
        from <Price usd={stat.fromUsd} />
      </>
    ),
  };
}

export function SectionBrowse({
  section,
  limit,
  showAllHref,
  children,
}: {
  section: OfferKind;
  limit?: number;
  showAllHref?: string;
  children?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [stats, setStats] = useState<Record<string, GameStat> | null>(null);
  const details = copy[section];

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/market?stats=sections")
      .then(async (response) => {
        const body = (await response.json()) as Partial<Record<OfferKind, Record<string, GameStat>>>;
        if (!cancelled && response.ok) setStats(body[section] ?? {});
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [section]);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...games].sort((a, b) => a.name.localeCompare(b.name, "en")).filter((game) => {
      const genreOk = genre === "All" || game.genre === genre;
      const services = game.services.map((service) => service.name).join(" ");
      const text = `${game.name} ${game.genre} ${services}`.toLowerCase();
      return genreOk && supportsCategory(game.slug, section) && (needle.length === 0 || text.includes(needle) || gameMatchesQuery(game, needle));
    });
  }, [query, genre]);
  const narrowed = query.trim().length > 0 || genre !== "All";
  const visible = !limit || narrowed ? list : list.slice(0, limit);
  const hidden = list.length - visible.length;

  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-2">
        <SectionTabs active={section} />
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">{details.eyebrow}</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          {details.accent ? (
            <>
              {details.title} <span className="text-[#22d3ee]">{details.accent}</span>
            </>
          ) : (
            details.title
          )}
        </h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">{details.description}</p>
        <SectionSearch value={query} onChange={setQuery} />
        <SectionCtas
          applyHref={details.applyHref}
          applyLabel={details.applyLabel}
          dashboardHref={details.dashboardHref}
          dashboardLabel={details.dashboardLabel}
        />
      </section>
      <section id="games" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-4 pb-16">
        <ScrollFade>
          <div className="flex gap-2 pb-1">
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
        </ScrollFade>
        {visible.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">No games match that search.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {visible.map((game) => {
              const lines = statLines(section, stats?.[game.slug], stats !== null);
              return (
                <li key={game.slug} className="min-w-0">
                  <GameCard slug={game.slug} name={game.name} href={gameHref(section, game.slug)} primary={lines.primary} secondary={lines.secondary} />
                </li>
              );
            })}
          </ul>
        )}
        {hidden > 0 && showAllHref ? (
          <Link href={showAllHref} className="relative z-40 mt-4 flex h-12 w-full items-center justify-center rounded-2xl border border-white/10 bg-[#171a21] font-semibold">
            Show all {list.length} games
          </Link>
        ) : null}
      </section>
      {children}
    </>
  );
}
