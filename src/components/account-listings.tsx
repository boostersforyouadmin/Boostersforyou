"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { Price } from "@/components/price";
import { listingLine, type AccountListing, type AccountRegion, type AccountTag } from "@/lib/accounts";

export function AccountListings({ listings }: { listings: AccountListing[] }) {
  const [rank, setRank] = useState("all");
  const [region, setRegion] = useState<"all" | AccountRegion>("all");
  const [delivery, setDelivery] = useState<"all" | AccountTag>("all");
  const [sort, setSort] = useState<"high" | "low">("high");
  const ranks = [...new Set(listings.map((listing) => listing.rank))];

  const visible = useMemo(() => {
    const filtered = listings.filter((listing) => {
      const rankOk = rank === "all" || listing.rank === rank;
      const regionOk = region === "all" || listing.region === region;
      const deliveryOk = delivery === "all" || listing.tags.includes(delivery);
      return rankOk && regionOk && deliveryOk;
    });
    return [...filtered].sort((a, b) => (sort === "high" ? b.priceAud - a.priceAud : a.priceAud - b.priceAud));
  }, [listings, rank, region, delivery, sort]);

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <select aria-label="Filter by rank" value={rank} onChange={(event) => setRank(event.target.value)} className="h-12 min-w-0 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm">
          <option value="all">Any rank</option>
          {ranks.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select aria-label="Filter by region" value={region} onChange={(event) => setRegion(event.target.value as "all" | AccountRegion)} className="h-12 min-w-0 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm">
          <option value="all">Region: NA / OCE</option>
          <option value="NA">NA</option>
          <option value="OCE">OCE</option>
        </select>
        <select aria-label="Filter by delivery" value={delivery} onChange={(event) => setDelivery(event.target.value as "all" | AccountTag)} className="h-12 min-w-0 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm">
          <option value="all">Any delivery</option>
          <option value="Instant delivery">Instant delivery</option>
          <option value="Hand-checked">Hand-checked</option>
        </select>
        <select aria-label="Sort by price" value={sort} onChange={(event) => setSort(event.target.value as "high" | "low")} className="h-12 min-w-0 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm">
          <option value="high">Price: high to low</option>
          <option value="low">Price: low to high</option>
        </select>
      </div>
      <ul className="mt-5 space-y-3">
        {visible.map((listing) => (
          <li key={listing.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-bold text-white">{listing.rank}</p>
                <p className="mt-1 text-sm text-[#c5ced6]">{listingLine(listing)}</p>
                <p className="mt-2 flex flex-wrap gap-2">
                  {listing.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-[#c4b5fd]/40 px-2 py-0.5 text-xs font-semibold text-[#c4b5fd]">
                      {tag}
                    </span>
                  ))}
                </p>
              </div>
              <div className="hidden shrink-0 items-center gap-3 sm:flex">
                <p className="font-bold text-white"><Price aud={listing.priceAud} /></p>
                <Link href={`/accounts/${listing.gameSlug}/${listing.id}`} className="inline-flex h-10 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
                  View
                </Link>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 sm:hidden">
              <p className="font-bold text-white"><Price aud={listing.priceAud} /></p>
              <Link href={`/accounts/${listing.gameSlug}/${listing.id}`} className="inline-flex h-10 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
                View
              </Link>
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 ? <p className="mt-6 text-sm text-muted-foreground">No listings match those filters.</p> : null}
    </>
  );
}
