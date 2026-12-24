import Link from "next/link";

import { Price } from "@/components/price";
import { SellerStatus } from "@/components/seller-status";
import { WatchLivePill } from "@/components/watch-live";
import type { MarketCard } from "@/lib/buyer-market";

export function OfferCard({ offer }: { offer: MarketCard }) {
  return (
    <article className="flex min-h-52 flex-col rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      {offer.seller ? (
        <div className="flex items-start justify-between gap-2">
          <Link href={`/sellers/${offer.seller.id}`} className="flex min-w-0 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-xs font-bold text-[#ffffff]">
              {initials(offer.seller.name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-[#c4b5fd]">{offer.seller.name}</span>
              <SellerStatus presence={offer.seller.presence} lastSeenLabel={offer.seller.lastSeenLabel} />
            </span>
          </Link>
          {offer.seller.positiveLabel ? (
            <span className="shrink-0 rounded-full bg-[#3a2e12] px-2 py-0.5 text-xs font-bold text-[#f5c451]">★ {offer.seller.positiveLabel.replace(" positive", "")}</span>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-[#8b98a5]">Site price</p>
      )}
      <h3 className="mt-3 text-sm font-bold leading-5 text-[#f8fafc]">{offer.title}</h3>
      {offer.streamLive ? <div className="mt-2"><WatchLivePill /></div> : null}
      <div className="mt-2 flex flex-wrap gap-1">
        {offer.chips.map((chip) => (
          <span key={chip} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-[#c5ced6]">
            {chip}
          </span>
        ))}
      </div>
      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
        <p>
          <span className="block text-[11px] text-[#8b98a5]">Price</span>
          <span className="text-xl font-extrabold text-white">
            {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : offer.priceAud != null ? <Price aud={offer.priceAud} /> : "Quote"}
            {offer.priceFrom ? <span className="ml-1 text-xs font-semibold text-[#c5ced6]">from</span> : null}
          </span>
          {offer.priceNote ? <span className="block text-[11px] text-[#8b98a5]">{offer.priceNote}</span> : null}
        </p>
        <Link href={offer.href} className="shrink-0 rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 py-2 text-sm font-bold text-[#ffffff]">
          View
        </Link>
      </div>
    </article>
  );
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
