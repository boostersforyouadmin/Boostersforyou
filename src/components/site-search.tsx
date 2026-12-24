"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Price } from "@/components/price";
import { SellerStatus } from "@/components/seller-status";
import type { GameHit, MarketCard, SellerHit } from "@/lib/buyer-market";
import { games as catalogue } from "@/lib/catalog";
import { gameMatchesQuery } from "@/lib/game-aliases";
import { supportedCategories, type CategoryId } from "@/lib/game-schemas";
import { realArt } from "@/lib/real-art";

const categoryPills: { id: CategoryId; label: string }[] = [
  { id: "boosting", label: "Boosting" },
  { id: "accounts", label: "Accounts" },
  { id: "currency", label: "Currency" },
  { id: "coaching", label: "Coaching" },
];

type Results = { games: GameHit[]; offers: MarketCard[]; featuredOffers: MarketCard[]; sellers: SellerHit[] };

export function SiteSearch({ autoFocus = false, onNavigate }: { autoFocus?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Results | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 1) {
      setResults(null);
      return;
    }
    const handle = window.setTimeout(() => {
      void fetch(`/api/market?q=${encodeURIComponent(query.trim())}`)
        .then((response) => response.json())
        .then((body) => setResults({ games: body.games ?? [], offers: body.offers ?? [], featuredOffers: body.featuredOffers ?? [], sellers: body.sellers ?? [] }))
        .catch(() => setResults({ games: [], offers: [], featuredOffers: [], sellers: [] }));
    }, 180);
    return () => window.clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function go(href: string) {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  }

  function submit() {
    const q = query.trim();
    if (!q) return;
    go(`/search?q=${encodeURIComponent(q)}`);
  }

  const localGames = useMemo<GameHit[]>(() => {
    const needle = query.trim();
    if (!needle) return [];
    return catalogue
      .filter((game) => gameMatchesQuery(game, needle))
      .slice(0, 4)
      .map((game) => {
        const art = realArt(game.slug);
        return { slug: game.slug, name: game.name, thumb: art.hero?.path ?? art.logo?.path ?? `/art/${game.slug}.jpg` };
      });
  }, [query]);
  const games = (results?.games.length ? results.games : localGames).slice(0, 4);
  const offers = results?.offers.slice(0, 4) ?? [];
  const featuredOffers = results?.featuredOffers.slice(0, 2) ?? [];
  const sellers = results?.sellers.slice(0, 4) ?? [];
  const empty = results && games.length + offers.length + featuredOffers.length + sellers.length === 0;

  return (
    <div ref={box} className="relative w-full">
      <label className="relative block">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8b98a5]" aria-hidden="true" />
        <input
          value={query}
          autoFocus={autoFocus}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Search games, offers, sellers…"
          aria-label="Search games, offers, sellers"
          className="h-10 w-full rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] pr-3 pl-9 text-sm text-[#f8fafc] placeholder:text-[#8b98a5] focus:border-[#c4b5fd] focus:ring-2 focus:ring-[#c4b5fd] focus:outline-none"
        />
      </label>
      {open && query.trim() ? (
        <div className="absolute top-12 right-0 left-0 z-[60] max-h-[70vh] overflow-y-auto rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#111420] p-2 shadow-2xl">
          {empty ? <p className="px-3 py-4 text-sm text-[#c5ced6]">No matches for “{query.trim()}”.</p> : null}
          {games.length ? (
            <Group title="Games">
              {games.map((game) => {
                const categories = categoryPills.filter((item) => supportedCategories(game.slug).includes(item.id));
                return (
                  <div key={game.slug} className="flex w-full items-center gap-2 rounded-xl px-2 py-2 hover:bg-white/5 md:flex-wrap">
                    <button type="button" onClick={() => go(`/games/${game.slug}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="relative block size-10 shrink-0 overflow-hidden rounded-lg">
                        <Image src={game.thumb} alt="" fill sizes="40px" className="object-cover" />
                      </span>
                      <span className="font-semibold break-words text-[#f8fafc] md:truncate">{game.name}</span>
                    </button>
                    {categories.length ? (
                      <div className="hidden flex-wrap items-center gap-1 md:flex md:justify-end">
                        {categories.map((category) => (
                          <button
                            key={category.id}
                            type="button"
                            onClick={() => go(`/games/${game.slug}?tab=${category.id}`)}
                            className="rounded-full border border-white/15 bg-[#131624] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#c5ced6] hover:border-[rgba(139,92,246,0.55)] hover:bg-[rgba(139,92,246,0.18)] hover:text-[#ddd6fe]"
                          >
                            {category.label}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </Group>
          ) : null}
          {offers.length ? (
            <div className="hidden md:block">
              <OfferGroup offers={offers} onOpen={go} />
            </div>
          ) : null}
          {featuredOffers.length ? (
            <div className="md:hidden">
              <OfferGroup offers={featuredOffers} onOpen={go} />
            </div>
          ) : null}
          {sellers.length ? (
            <Group title="Sellers">
              {sellers.map((seller) => (
                <button key={seller.id} type="button" onClick={() => go(`/sellers/${seller.id}`)} className="block w-full rounded-xl px-2 py-2 text-left hover:bg-white/5">
                  <span className="block font-semibold text-[#c4b5fd]">{seller.name}</span>
                  <SellerStatus presence={seller.presence} lastSeenLabel={seller.lastSeenLabel} />
                  <span className="block text-xs text-[#c5ced6]">{seller.positiveLabel ?? "No rating yet"}</span>
                </button>
              ))}
            </Group>
          ) : null}
          <Link href={`/search?q=${encodeURIComponent(query.trim())}`} onClick={() => { setOpen(false); onNavigate?.(); }} className="mt-1 block rounded-xl px-3 py-2 text-sm font-bold text-[#c4b5fd] hover:bg-white/5">
            See all results
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function OfferGroup({ offers, onOpen }: { offers: MarketCard[]; onOpen: (href: string) => void }) {
  return (
    <Group title="Offers">
      {offers.map((offer) => (
        <button key={`${offer.kind}-${offer.id}`} type="button" onClick={() => onOpen(offer.href)} className="block w-full rounded-xl px-2 py-2 text-left hover:bg-white/5">
          <span className="block font-semibold text-[#f8fafc]">{offer.title}</span>
          <span className="block text-xs text-[#c5ced6]">
            {offer.gameName}
            {offer.seller ? ` · ${offer.seller.name}` : ""}
            {" · "}
            {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : offer.priceAud != null ? <Price aud={offer.priceAud} /> : "Quote"}
          </span>
        </button>
      ))}
    </Group>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-2 py-1 text-[11px] font-bold tracking-wide text-[#8b98a5] uppercase">{title}</p>
      {children}
    </div>
  );
}
