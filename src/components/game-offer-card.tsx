"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Price } from "@/components/price";
import { WatchLivePill } from "@/components/watch-live";
import type { MarketCard } from "@/lib/buyer-market";
import { useCurrency } from "@/lib/currency-context";

export function GameOfferCard({ offer }: { offer: MarketCard }) {
  const { currency } = useCurrency();
  const badge = (offer.service || offer.kind).replace(/[_-]+/g, " ");
  const seller = offer.seller;
  const rating = seller?.positiveLabel ? seller.positiveLabel.replace(" positive", "") : null;
  const details = cardDetails(offer);
  const extra = extraDetails(offer, details);

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-[rgba(139,92,246,0.28)] bg-[#151826]">
      <Link href={offer.href} className="block px-[18px] pt-[18px]">
        <h3 className="line-clamp-2 text-[18px] leading-[1.3] font-extrabold tracking-[-0.01em] text-white md:min-h-[2.6em]">
          {offer.title}
        </h3>
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 px-[18px]">
        <span className="inline-flex h-[18px] items-center rounded-[6px] border border-[rgba(167,139,250,0.22)] bg-[rgba(139,92,246,0.12)] px-[7px] text-[10px] leading-none font-bold tracking-[0.04em] text-[#ddd6fe] uppercase">
          {badge}
        </span>
        {offer.streamLive ? <WatchLivePill /> : null}
      </div>
      <div className="mt-auto flex items-center gap-2 px-[18px] pt-3.5 text-[13px] font-semibold text-[#d5d9e6] md:flex-wrap md:gap-x-2 md:gap-y-1.5 md:text-[12.5px]">
        {details.map((item, index) => (
          <span key={`${item.kind}-${item.value}`} className="contents">
            {index > 0 ? <span className="h-3.5 w-px shrink-0 bg-white/18" aria-hidden="true" /> : null}
            {item.kind === "delivery" ? (
              <span className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap text-[#c4b5fd] md:gap-1.5">
                <ClockIcon />
                {item.nextRun ? <NextRun value={item.value} /> : item.value}
              </span>
            ) : (
              <span className="min-w-0 truncate whitespace-nowrap">{item.value}</span>
            )}
          </span>
        ))}
        <Link
          href={offer.href}
          title={extra || "Offer details"}
          aria-label={extra ? `Offer details: ${extra}` : "Offer details"}
          className="ml-auto inline-flex shrink-0 text-[#a78bfa]"
        >
          <InfoIcon />
        </Link>
      </div>
      <div className="flex items-center gap-2.5 px-[18px] pt-4 pb-[18px]">
        {seller ? (
          <Link href={`/sellers/${seller.id}`} className="flex min-w-0 items-center gap-2.5">
            <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#4f46e5,#7c3aed)] text-[13px] font-extrabold text-white">
              {initials(seller.name)}
              {seller.presence === "online" ? <span className="absolute right-0 bottom-0 size-2 rounded-full border-2 border-[#151826] bg-emerald-400" aria-hidden="true" /> : null}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-bold text-white">{seller.name}</span>
              <span className="mt-0.5 block truncate text-[12.5px] text-[#b7bfd0]">{rating ? `★ ${rating}` : seller.completed > 0 ? `${seller.completed} orders` : "New seller"}</span>
            </span>
          </Link>
        ) : (
          <span className="text-[12.5px] text-[#b7bfd0]">Listed price</span>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-[rgba(139,92,246,0.22)] bg-[rgba(99,102,241,0.08)] px-[18px] py-3.5">
        <p>
          <span className="block text-[12px] font-bold text-[#c4b5fd]">Price</span>
          <span className="mt-0.5 block text-[22px] leading-none font-extrabold tracking-[-0.02em] text-white">
            {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : offer.priceAud != null ? <Price aud={offer.priceAud} /> : "Quote"}
            {offer.priceUsd != null || offer.priceAud != null ? <span className="ml-1.5 text-[12px] font-bold text-[#c4b5fd]">{currency}</span> : null}
            {offer.priceFrom ? <span className="ml-1.5 text-[12px] font-bold text-[#c4b5fd]">from</span> : null}
          </span>
          {offer.priceCaption && offer.priceCaption !== "total" && offer.priceCaption !== "from" ? (
            <span className="mt-0.5 block text-[11px] text-[#c4b5fd]">{offer.priceCaption}</span>
          ) : null}
        </p>
        <Link
          href={offer.href}
          className="inline-flex h-11 min-w-[92px] shrink-0 items-center justify-center rounded-[14px] border border-[rgba(167,139,250,0.35)] bg-[linear-gradient(135deg,#4f46e5,#7c3aed)] px-[22px] text-[15px] font-extrabold text-white md:h-10 md:min-w-[76px] md:px-4"
        >
          View
        </Link>
      </div>
    </article>
  );
}

type DetailItem = { kind: "text" | "delivery"; value: string; nextRun?: boolean };

function specValue(offer: MarketCard, ...labels: string[]) {
  for (const label of labels) {
    const match = (offer.specs ?? []).find((spec) => spec.label === label);
    const value = match?.value.trim() ?? "";
    if (value && value !== "—" && value !== "-") return value;
  }
  return null;
}

function cardDetails(offer: MarketCard): DetailItem[] {
  const items: DetailItem[] = [];
  const server = offer.server?.trim() || specValue(offer, "SERVER", "REGION", "PLATFORM");
  const mode = specValue(offer, "MODE", "FACTION", "LANGUAGE", "FORMAT", "PLATFORM");
  const delivery = specValue(offer, "START", "DELIVERY") || offer.deliveries?.[0] || null;
  const nextRun = offer.nextRun || specValue(offer, "NEXT RUN");

  if (server) items.push({ kind: "text", value: server });
  if (mode && mode !== server) items.push({ kind: "text", value: mode });
  if (nextRun) items.push({ kind: "delivery", value: nextRun, nextRun: true });
  else if (delivery && !/^instant(\s+delivery)?$/i.test(delivery)) items.push({ kind: "delivery", value: delivery });
  else if (delivery && offer.kind === "accounts") items.push({ kind: "delivery", value: delivery });
  return items;
}

function extraDetails(offer: MarketCard, shown: DetailItem[]) {
  const visible = new Set(shown.map((item) => item.value.toLowerCase()));
  return (offer.specs ?? [])
    .map((spec) => spec.value.trim())
    .filter((value) => value && value !== "—" && !visible.has(value.toLowerCase()))
    .join(" · ");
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

function ClockIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}
