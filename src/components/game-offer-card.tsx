"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Price } from "@/components/price";
import type { MarketCard } from "@/lib/buyer-market";

export function GameOfferCard({ offer }: { offer: MarketCard }) {
  const badge = (offer.service || offer.kind).replace(/[_-]+/g, " ");
  const specs = (offer.specs ?? []).filter((spec) => spec.value.trim() && spec.value.trim() !== "—");
  const seller = offer.seller;
  const rating = seller?.positiveLabel ? seller.positiveLabel.replace(" positive", "") : null;

  return (
    <article className="flex h-full flex-col rounded-2xl border-[1.5px] border-[rgba(34,211,238,0.45)] bg-[#171a21] p-4 shadow-[0_0_0_1px_rgba(34,211,238,0.08),0_12px_30px_rgba(0,0,0,0.28)] transition hover:border-[rgba(34,211,238,0.75)]">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-[#22d3ee]/15 px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#22d3ee] uppercase">• {badge}</span>
        <p className="text-right">
          <span className="block text-xl font-extrabold text-[#f4f7f8]">
            {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : offer.priceAud != null ? <Price aud={offer.priceAud} /> : "Quote"}
          </span>
          {offer.priceCaption ? <span className="block text-[11px] text-[#c5ced6]">{offer.priceCaption}</span> : null}
        </p>
      </div>
      <Link href={offer.href} className="mt-3 line-clamp-2 text-lg font-bold text-[#f4f7f8]">
        {offer.title}
      </Link>
      {specs.length > 0 ? (
        <dl className={`mt-3 grid gap-2 rounded-xl border border-white/[0.06] bg-[#0f1218] p-3 ${specs.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
          {specs.slice(0, 4).map((spec) => (
            <div key={`${spec.label}-${spec.value}`} className="min-w-0">
              <dt className="text-[10px] font-bold tracking-wide text-[#94a3b8] uppercase">{spec.label}</dt>
              <dd className="mt-0.5 truncate text-sm font-semibold text-[#f4f7f8]">
                {spec.label === "NEXT RUN" ? <NextRun value={spec.value} /> : spec.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-3">
        {seller ? (
          <Link href={`/sellers/${seller.id}`} className="flex min-w-0 items-center gap-2">
            <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-[#22d3ee] text-xs font-bold text-[#041316]">
              {initials(seller.name)}
              {seller.presence === "online" ? <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[#171a21] bg-emerald-400" aria-hidden="true" /> : null}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-[#f4f7f8]">{seller.name}</span>
              <span className="block truncate text-[11px] text-[#c5ced6]">{rating ? `★ ${rating}` : seller.completed > 0 ? `${seller.completed} orders` : "New seller"}</span>
            </span>
          </Link>
        ) : (
          <span className="text-xs text-[#94a3b8]">Listed price</span>
        )}
        <Link href={offer.href} className="shrink-0 rounded-full bg-[#22d3ee] px-4 py-2 text-sm font-bold text-[#041316]">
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
