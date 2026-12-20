"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { OfferCard } from "@/components/offer-card";
import { ScrollFade } from "@/components/scroll-fade";
import { SellerStatus } from "@/components/seller-status";
import type { GameHit, MarketCard, OfferKind, SellerHit } from "@/lib/buyer-market";

const tabs = ["all", "games", "boosting", "accounts", "currency", "coaching", "sellers"] as const;
type Tab = (typeof tabs)[number];

export function SearchResults() {
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const [tab, setTab] = useState<Tab>("all");
  const [data, setData] = useState<{ games: GameHit[]; offers: MarketCard[]; sellers: SellerHit[] } | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      setData({ games: [], offers: [], sellers: [] });
      return;
    }
    let cancelled = false;
    void fetch(`/api/market?q=${encodeURIComponent(query.trim())}`)
      .then((response) => response.json())
      .then((body) => {
        if (!cancelled) setData({ games: body.games ?? [], offers: body.offers ?? [], sellers: body.sellers ?? [] });
      })
      .catch(() => {
        if (!cancelled) setData({ games: [], offers: [], sellers: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  const offers = data?.offers.filter((offer) => tab === "all" || offer.kind === (tab as OfferKind)) ?? [];
  const showGames = tab === "all" || tab === "games";
  const showSellers = tab === "all" || tab === "sellers";
  const showOffers = tab !== "games" && tab !== "sellers";
  const empty = data && ((showGames ? data.games.length : 0) + (showSellers ? data.sellers.length : 0) + (showOffers ? offers.length : 0)) === 0;

  return (
    <article className="site-shell py-8 pb-24">
      <h1 className="text-3xl font-extrabold text-white">Search</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{query.trim() ? `Results for “${query.trim()}”` : "Type a game, offer, or seller."}</p>
      <ScrollFade className="mt-4">
        <div className="flex gap-1 rounded-xl bg-[rgba(255,255,255,0.045)] p-1">
          {tabs.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`shrink-0 cursor-pointer rounded-lg px-3 py-2 text-sm font-bold capitalize ${tab === item ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "text-[#c5ced6]"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </ScrollFade>
      {!data ? <p className="mt-6 text-sm text-[#c5ced6]">Searching…</p> : null}
      {empty ? <p className="mt-6 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5 text-sm text-[#c5ced6]">No matches for “{query.trim() || "that search"}”.</p> : null}
      {showGames && data && data.games.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-sm font-bold tracking-wide text-[#8b98a5] uppercase">Games</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {data.games.map((game) => (
              <Link key={game.slug} href={`/games/${game.slug}`} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-3">
                <span className="relative block size-14 overflow-hidden rounded-xl">
                  <Image src={game.thumb} alt="" fill sizes="56px" className="object-cover" />
                </span>
                <span className="font-bold text-white">{game.name}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      {showOffers && offers.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-sm font-bold tracking-wide text-[#8b98a5] uppercase">Offers</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {offers.map((offer) => (
              <OfferCard key={`${offer.kind}-${offer.id}`} offer={offer} />
            ))}
          </div>
        </section>
      ) : null}
      {showSellers && data && data.sellers.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-sm font-bold tracking-wide text-[#8b98a5] uppercase">Sellers</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {data.sellers.map((seller) => (
              <li key={seller.id}>
                <Link href={`/sellers/${seller.id}`} className="block rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
                  <span className="font-bold text-[#c4b5fd]">{seller.name}</span>
                  <span className="mt-1 block"><SellerStatus presence={seller.presence} lastSeenLabel={seller.lastSeenLabel} /></span>
                  <span className="mt-1 block text-sm text-[#c5ced6]">{seller.positiveLabel ?? "No rating yet"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
