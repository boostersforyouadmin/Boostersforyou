"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Price } from "@/components/price";
import type { MarketCard, SellerProfile as SellerData } from "@/lib/buyer-market";
import { sellerMessageHref } from "@/lib/message-link";
import { dedupeOfferChips } from "@/lib/offer-chips";

const kindLabel = {
  boosting: "BOOSTING",
  accounts: "ACCOUNTS",
  currency: "CURRENCY",
  coaching: "COACHING",
} as const;

const categoryName = {
  boosting: "Boosting",
  accounts: "Accounts",
  currency: "Currency",
  coaching: "Coaching",
} as const;

type SortKey = "newest" | "price-asc" | "price-desc";

export function SellerProfile({ id }: { id: string }) {
  const [seller, setSeller] = useState<SellerData | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/market?seller=${encodeURIComponent(id)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!cancelled) setSeller(response.ok ? body.seller : null);
      })
      .catch(() => {
        if (!cancelled) setSeller(null);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (seller === undefined) return <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-[#c5ced6]">Loading seller…</p>;
  if (!seller) return <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-[#c5ced6]">That seller profile is not available.</p>;

  return <SellerStorefront seller={seller} />;
}

function SellerStorefront({ seller }: { seller: SellerData }) {
  const offers = useMemo(() => seller.groups.flatMap((group) => group.offers), [seller.groups]);
  const [game, setGame] = useState("all");
  const [category, setCategory] = useState<"all" | MarketCard["kind"]>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [copied, setCopied] = useState(false);
  const categories = [...new Set(offers.map((offer) => offer.kind))];
  const visible = offers
    .filter((offer) => (game === "all" || offer.gameSlug === game) && (category === "all" || offer.kind === category))
    .sort((a, b) => {
      if (sort === "price-asc") return (a.priceUsd ?? Number.POSITIVE_INFINITY) - (b.priceUsd ?? Number.POSITIVE_INFINITY);
      if (sort === "price-desc") return (b.priceUsd ?? -1) - (a.priceUsd ?? -1);
      return Date.parse(b.createdAt ?? "") - Date.parse(a.createdAt ?? "") || a.title.localeCompare(b.title);
    });
  const cover = seller.groups[0]?.art;
  const online = seller.presence === "online";
  const rating = seller.positiveLabel ? seller.positiveLabel.replace(" positive", "") : "New";
  const positive = seller.positiveRate != null ? `${Math.round(seller.positiveRate * 100)}%` : "New";

  function selectGame(slug: string) {
    setGame((current) => (current === slug ? "all" : slug));
  }

  async function shareProfile() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-6 text-[#f4f7f8]">
      <p className="text-sm text-[#c5ced6]">
        <Link href="/games" className="text-[#22d3ee]">
          Games
        </Link>
        <span aria-hidden="true"> / </span>
        {seller.name}
      </p>

      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#171a21]">
            <div className="relative h-20 bg-[#10141b]">
              {cover ? <Image src={cover} alt="" fill sizes="340px" className="object-cover" /> : null}
              <div className="absolute inset-0 bg-gradient-to-t from-[#171a21] via-[#0f1115]/55 to-[#0f1115]/25" />
            </div>
            <div className="px-4 pb-4">
              <span className="relative -mt-8 grid size-16 place-items-center rounded-full border-4 border-[#171a21] bg-[#22d3ee] text-lg font-extrabold text-[#041316]">
                {seller.initials}
                <span className={`absolute right-0.5 bottom-0.5 size-3 rounded-full border-2 border-[#171a21] ${online ? "bg-emerald-400" : seller.presence === "away" ? "bg-amber-400" : "bg-[#8b98a5]"}`} aria-hidden="true" />
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-[#f4f7f8]">{seller.name}</h1>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-0.5 text-xs text-[#c5ced6]">
                <span className={`size-1.5 rounded-full ${online ? "bg-emerald-400" : seller.presence === "away" ? "bg-amber-400" : "bg-[#8b98a5]"}`} aria-hidden="true" />
                {online ? "Online" : seller.presence === "away" ? "Away" : seller.lastSeenLabel ? `Last seen ${seller.lastSeenLabel}` : "Offline"}
              </p>
              <p className="mt-3 text-sm leading-5 text-[#c5ced6]">{seller.bio || (seller.sells.length > 0 ? seller.sells.join(" · ") : "No public offers yet")}</p>
              {seller.tenure ? <p className="mt-1 text-xs text-[#94a3b8]">{seller.tenure}</p> : null}
              <dl className="mt-4 grid grid-cols-2 gap-2">
                <Metric label="Rating" value={rating} />
                <Metric label="Positive %" value={positive} />
                <Metric label="Completed orders" value={String(seller.completed)} />
                <Metric label="Reviews" value={String(seller.reviewCount)} />
              </dl>
              <Link href={sellerMessageHref(seller.id)} className="mt-4 flex h-11 items-center justify-center rounded-xl bg-[#22d3ee] text-sm font-bold text-[#041316]">
                Message seller
              </Link>
              <button type="button" onClick={() => void shareProfile()} className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-white/15 text-sm font-bold text-[#f4f7f8]">
                {copied ? "Copied ✓" : "Share profile"}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <h2 className="text-sm font-bold text-[#f4f7f8]">Trust & protection</h2>
            <ul className="mt-3 space-y-2">
              {[
                "Boostersforyou holds payment until delivery",
                "7-day payout hold on Accounts",
                "24h / confirmation payout on Boosting, Currency & Coaching",
                "Native buyer–seller messaging",
              ].map((item) => (
                <li key={item} className="flex gap-2 text-sm leading-5 text-[#c5ced6]">
                  <span className="text-[#22d3ee]" aria-hidden="true">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <h2 className="text-sm font-bold text-[#f4f7f8]">Games offered</h2>
            {seller.groups.length === 0 ? (
              <p className="mt-3 text-sm text-[#c5ced6]">No active games yet.</p>
            ) : (
              <ul className="mt-3 space-y-1">
                <li>
                  <button type="button" onClick={() => setGame("all")} className={`flex w-full items-center justify-between rounded-xl px-2 py-2 text-left text-sm ${game === "all" ? "bg-[#22d3ee]/10 text-[#22d3ee]" : "text-[#c5ced6]"}`}>
                    <span className="font-semibold">All Games</span>
                    <span>{offers.length}</span>
                  </button>
                </li>
                {seller.groups.map((group) => {
                  const active = game === group.gameSlug;
                  return (
                    <li key={group.gameSlug}>
                      <button type="button" onClick={() => selectGame(group.gameSlug)} className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left ${active ? "bg-[#22d3ee]/10 text-[#22d3ee]" : "text-[#c5ced6]"}`}>
                        <span className="relative size-8 shrink-0 overflow-hidden rounded-lg bg-[#10141b]">
                          <Image src={group.logo ?? group.art} alt="" fill sizes="32px" className="object-cover" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{group.gameName}</span>
                        <span className="text-xs">{group.offers.length}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>

        <div className="min-w-0 space-y-6">
          <section className="min-w-0 rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-xl font-extrabold text-[#f4f7f8]">
                Active offers <span className="text-sm font-semibold text-[#94a3b8]">{visible.length}</span>
              </h2>
              <label className="text-xs text-[#94a3b8]">
                Sort
                <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} className="mt-1 block h-10 rounded-xl border border-white/10 bg-[#10141b] px-2 text-sm text-[#f4f7f8]">
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </label>
            </div>
            <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1">
              <FilterTab label="All Games" active={game === "all"} onClick={() => setGame("all")} />
              {seller.groups.map((group) => (
                <FilterTab key={group.gameSlug} label={group.gameName} active={game === group.gameSlug} onClick={() => selectGame(group.gameSlug)} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <FilterTab label="All" active={category === "all"} onClick={() => setCategory("all")} />
              {categories.map((kind) => (
                <FilterTab key={kind} label={categoryName[kind]} active={category === kind} onClick={() => setCategory(kind)} />
              ))}
            </div>
            {visible.length === 0 ? (
              <p className="mt-4 rounded-xl bg-[#10141b] px-3 py-4 text-sm text-[#c5ced6]">No offers match these filters.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {visible.map((offer) => (
                  <OfferRow key={`${offer.kind}-${offer.id}`} offer={offer} />
                ))}
              </ul>
            )}
          </section>

          <section id="reviews" className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <h2 className="text-xl font-extrabold text-[#f4f7f8]">
              Buyer reviews <span className="text-sm font-semibold text-[#94a3b8]">{seller.reviewCount}</span>
            </h2>
            {seller.reviews.length === 0 ? (
              <div className="mt-4 rounded-xl bg-[#10141b] px-4 py-6 text-center">
                <p className="text-sm text-[#c5ced6]">No reviews yet — verified buyer reviews appear here after completed orders.</p>
              </div>
            ) : (
              <ReviewList reviews={seller.reviews} />
            )}
          </section>
        </div>
      </div>
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#10141b] px-3 py-2">
      <dd className="text-base font-extrabold text-[#f4f7f8]">{value}</dd>
      <dt className="text-[11px] text-[#94a3b8]">{label}</dt>
    </div>
  );
}

function FilterTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${active ? "border-[#22d3ee] bg-[#22d3ee] text-[#041316]" : "border-white/10 text-[#c5ced6]"}`}>
      {label}
    </button>
  );
}

function OfferRow({ offer }: { offer: MarketCard }) {
  const chips = dedupeOfferChips(offer.chips, offer.kind === "accounts");
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#10141b] p-3 sm:flex-row sm:items-center">
      <span className="relative h-20 w-full shrink-0 overflow-hidden rounded-lg sm:h-16 sm:w-24">
        <Image src={offer.art ?? "/art/world-of-warcraft.jpg"} alt="" fill sizes="96px" className="object-cover" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold tracking-[0.14em] text-[#22d3ee]">{kindLabel[offer.kind]}</p>
        <h3 className="mt-1 text-sm font-bold text-[#f4f7f8]">{offer.title}</h3>
        {chips.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {chips.map((chip) => (
              <span key={chip} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-[#c5ced6]">
                {chip}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
        <p className="text-lg font-extrabold text-[#f4f7f8]">
          {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : "Quote"}
          {offer.priceNote ? <span className="mt-0.5 block text-[11px] font-medium text-[#94a3b8]">{offer.priceNote}</span> : null}
        </p>
        <Link href={offer.href} className="rounded-lg bg-[#22d3ee] px-4 py-2 text-sm font-bold text-[#041316]">
          View
        </Link>
      </div>
    </li>
  );
}

function ReviewList({ reviews }: { reviews: SellerData["reviews"] }) {
  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  const buckets = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((review) => Math.round(review.rating) === stars).length,
  }));
  return (
    <div className="mt-4">
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <div>
          <p className="text-3xl font-extrabold text-[#f4f7f8]">{average.toFixed(1)}</p>
          <p className="text-sm text-[#c5ced6]">★ average</p>
        </div>
        <ul className="space-y-1">
          {buckets.map((bucket) => (
            <li key={bucket.stars} className="flex items-center gap-2 text-xs text-[#c5ced6]">
              <span className="w-8">{bucket.stars}★</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <span className="block h-full bg-[#22d3ee]" style={{ width: `${(bucket.count / reviews.length) * 100}%` }} />
              </span>
              <span className="w-6 text-right">{bucket.count}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="mt-4 space-y-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-xl bg-[#10141b] px-3 py-3">
            <p className="text-sm font-bold text-[#f4f7f8]">★ {review.rating.toFixed(1)}</p>
            <p className="mt-1 text-sm leading-5 text-[#c5ced6]">{review.body}</p>
            {review.gameName ? <p className="mt-1 text-xs text-[#94a3b8]">{review.gameName}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
