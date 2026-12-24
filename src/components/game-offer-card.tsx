"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Price } from "@/components/price";
import { WatchLivePill } from "@/components/watch-live";
import type { MarketCard } from "@/lib/buyer-market";

export function GameOfferCard({ offer }: { offer: MarketCard }) {
  const badge = (offer.service || offer.kind).replace(/[_-]+/g, " ");
  const specs = (offer.specs ?? [])
    .filter((spec) => spec.value.trim() && spec.value.trim() !== "—")
    .filter((spec) => offer.kind === "accounts" || !/^instant(\s+delivery)?$/i.test(spec.value.trim()))
    .slice(0, 4);
  const seller = offer.seller;
  const rating = seller?.positiveLabel ? seller.positiveLabel.replace(" positive", "") : null;

  return (
    <article className="glass-card flex h-full min-h-[210px] flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="flex flex-wrap items-center gap-1">
          <span className="pill-soft px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase">{badge}</span>
          {offer.streamLive ? <WatchLivePill /> : null}
        </span>
        <p className="text-right">
          <span className="block text-base font-extrabold text-[#f8fafc]">
            {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : offer.priceAud != null ? <Price aud={offer.priceAud} /> : "Quote"}
          </span>
          {offer.priceCaption ? <span className="block text-[10px] text-[#c4b5fd]">{offer.priceCaption}</span> : null}
        </p>
      </div>
      <Link href={offer.href} className="mt-2 line-clamp-2 text-sm font-bold leading-5 text-[#f8fafc]">
        {offer.title}
      </Link>
      {specs.length > 0 ? (
        <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-[#c4b5fd]">
          {specs.map((spec, index) => (
            <span key={`${spec.label}-${spec.value}`}>
              {index > 0 ? <span className="text-white/30"> · </span> : null}
              {spec.label === "NEXT RUN" ? <NextRun value={spec.value} /> : spec.value}
            </span>
          ))}
        </p>
      ) : null}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        {seller ? (
          <Link href={`/sellers/${seller.id}`} className="flex min-w-0 items-center gap-2">
            <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[10px] font-bold text-white">
              {initials(seller.name)}
              {seller.presence === "online" ? <span className="absolute right-0 bottom-0 size-2 rounded-full border-2 border-[#0b0d14] bg-emerald-400" aria-hidden="true" /> : null}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-[#f8fafc]">{seller.name}</span>
              <span className="block truncate text-[10px] text-[#c4b5fd]">{rating ? `★ ${rating}` : seller.completed > 0 ? `${seller.completed} orders` : "New seller"}</span>
            </span>
          </Link>
        ) : (
          <span className="text-[11px] text-[#a5b4fc]">Listed price</span>
        )}
        <Link href={offer.href} className="btn-primary h-8 shrink-0 px-3 text-xs">
          View →
        </Link>
      </div>
    </article>
  );
}

function NextRun({ value }: { value: string }) {
  const label = useSyncExternalStore(
    () => () => undefined,
    () => formatRun(value),
    () => value,
  );
  return <>{label}</>;
}

function formatRun(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
