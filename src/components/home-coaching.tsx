"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { realArt } from "@/lib/real-art";

const featuredGames = [
  { slug: "valorant", name: "Valorant" },
  { slug: "league-of-legends", name: "League of Legends" },
  { slug: "world-of-warcraft", name: "World of Warcraft" },
  { slug: "counter-strike-2", name: "Counter-Strike 2" },
  { slug: "path-of-exile-2", name: "Path of Exile 2" },
] as const;

type CoachingListing = {
  id: string;
  coachName: string;
  gameSlug: string;
  title: string;
};

function coachInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function HomeCoaching() {
  const [listings, setListings] = useState<CoachingListing[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/coaching")
      .then(async (response) => {
        const body = (await response.json()) as { listings?: CoachingListing[] };
        if (!cancelled && response.ok) setListings(body.listings ?? []);
      })
      .catch(() => {
        if (!cancelled) setListings([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const listingByGame = useMemo(() => {
    const map = new Map<string, CoachingListing>();
    for (const listing of listings ?? []) {
      if (!map.has(listing.gameSlug) && listing.coachName.trim().length > 0) {
        map.set(listing.gameSlug, listing);
      }
    }
    return map;
  }, [listings]);

  return (
    <section className="site-shell py-6" aria-labelledby="home-coaching-heading">
      <div className="mb-3.5 flex items-end justify-between gap-4 md:mb-[18px]">
        <div>
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.16em] text-[#c4b5fd] uppercase">Approved coaches</p>
          <h2 id="home-coaching-heading" className="text-[22px] leading-[1.15] font-extrabold tracking-[-0.02em] text-[#f8fafc] md:text-[26px]">
            Game Coaching
          </h2>
          <p className="mt-1.5 text-[13px] leading-normal text-[#c5ced6] md:text-sm md:leading-normal">
            Book 1-on-1 sessions with approved coaches. Boostersforyou holds payment until you confirm the session.
          </p>
        </div>
        <Link
          href="/coaching"
          className="mt-0.5 inline-flex h-[34px] shrink-0 items-center rounded-full border border-[rgba(196,181,253,0.45)] bg-white/[0.04] px-3 text-xs font-bold whitespace-nowrap text-[#c4b5fd] backdrop-blur-[10px] md:mt-0 md:h-[38px] md:px-4 md:text-[13px]"
        >
          View all →
        </Link>
      </div>

      <div className="-mr-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pr-4 pb-1 [scrollbar-width:none] md:mr-0 md:grid md:grid-cols-5 md:gap-3.5 md:overflow-visible md:pr-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
        {featuredGames.map((game) => {
          const listing = listingByGame.get(game.slug);
          return <CoachingCard key={game.slug} slug={game.slug} name={game.name} listing={listing} />;
        })}
      </div>
    </section>
  );
}

function CoachingCard({
  slug,
  name,
  listing,
}: {
  slug: string;
  name: string;
  listing?: CoachingListing;
}) {
  const art = realArt(slug);
  const hero = art.hero?.path ?? `/art/${slug}.jpg`;
  const logo = art.logo?.path;
  const wow = slug === "world-of-warcraft";
  const href = `/coaching/${slug}`;
  const coachName = listing?.coachName.trim() ?? "";
  const initials = coachInitials(coachName);

  return (
    <Link
      href={href}
      className="relative w-[72%] shrink-0 snap-start overflow-hidden rounded-[22px] border border-white/10 bg-white/[0.045] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-[14px] md:w-auto"
    >
      <span className="relative block h-[140px] overflow-hidden md:h-[150px]">
        <Image src={hero} alt="" fill sizes="(max-width: 768px) 72vw, 20vw" className="object-cover" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,13,20,0.05)_30%,rgba(16,18,28,0.92)_100%)]" />
        {logo ? (
          <span className="absolute top-[46%] left-1/2 h-16 w-[62%] -translate-x-1/2 -translate-y-1/2">
            <Image
              src={logo}
              alt=""
              fill
              sizes="160px"
              className={`object-contain object-center ${wow ? "" : "drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]"}`}
            />
          </span>
        ) : null}
        <span className="absolute top-2.5 left-2.5 inline-flex h-6 items-center rounded-full border border-white/18 bg-[rgba(11,13,20,0.55)] px-2.5 text-[11px] font-extrabold text-white backdrop-blur-sm">
          Coaching
        </span>
      </span>
      <span className={`relative block px-4 pb-4 ${coachName ? "-mt-[26px]" : "pt-3"}`}>
        {coachName ? (
          <>
            <span className="flex size-[52px] items-center justify-center rounded-full border-[3px] border-[#12141d] bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[15px] font-extrabold text-white shadow-[0_6px_18px_-6px_rgba(139,92,246,0.8)]">
              {initials}
            </span>
            <span className="mt-2.5 block text-base font-extrabold text-[#f8fafc]">{coachName}</span>
          </>
        ) : (
          <span className="block text-base font-extrabold text-[#f8fafc]">{name}</span>
        )}
        <span className="mt-2.5 flex min-h-6 flex-wrap gap-1.5">
          <span className="inline-flex h-6 items-center rounded-full border border-[rgba(139,92,246,0.35)] bg-[rgba(99,102,241,0.18)] px-2.5 text-[11.5px] font-bold whitespace-nowrap text-[#ddd6fe]">
            {name}
          </span>
        </span>
        <span className="mt-3.5 inline-flex h-10 w-full items-center justify-center rounded-full border border-[rgba(196,181,253,0.5)] bg-white/[0.07] text-sm font-extrabold text-[#ede9fe] backdrop-blur-[10px]">
          Book Session
        </span>
      </span>
    </Link>
  );
}
