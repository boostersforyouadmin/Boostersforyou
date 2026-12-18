"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Price } from "@/components/price";
import { SellerStatus } from "@/components/seller-status";
import type { SellerProfile as SellerData } from "@/lib/buyer-market";
import { sellerMessageHref } from "@/lib/message-link";

const kindLabel = {
  boosting: "Boosting",
  accounts: "Accounts",
  currency: "Currency",
  coaching: "Coaching",
} as const;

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

  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-6">
      <p className="text-sm text-[#c5ced6]">
        <Link href="/games" className="text-[#22d3ee]">
          Games
        </Link>
        <span aria-hidden="true"> / </span>
        {seller.name}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-full bg-[#22d3ee] text-xl font-extrabold text-[#041316]">{seller.initials}</span>
        <div>
          <h1 className="text-3xl font-extrabold text-white">{seller.name}</h1>
          <SellerStatus presence={seller.presence} lastSeenLabel={seller.lastSeenLabel} />
          <p className="mt-1 text-sm text-[#c5ced6]">
            {[seller.sells.join(" · ") || "No public offers yet", seller.tenure].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Link href={sellerMessageHref(seller.id)} className="inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">
          Message seller
        </Link>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Rating" value={seller.positiveLabel ? seller.positiveLabel.replace(" positive", "") : "—"} />
        <Stat label="Positive reviews" value={seller.positiveLabel ?? "—"} />
        <Stat label="Completed orders" value={String(seller.completed)} />
        <div className="rounded-2xl border border-[#22d3ee] bg-[#171a21] p-4">
          <p className="text-2xl font-extrabold text-white">{seller.reviewCount}</p>
          <p className="text-sm text-[#c5ced6]">Reviews</p>
          <a href="#reviews" className="mt-2 inline-block text-sm font-bold text-[#22d3ee]">
            Show reviews
          </a>
        </div>
      </div>

      {seller.groups.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-white/10 bg-[#171a21] p-5 text-sm text-[#c5ced6]">No public offers yet.</p>
      ) : (
        seller.groups.map((group) => (
          <section key={group.gameSlug} className="mt-8">
            <div className="flex items-center gap-3">
              <span className="relative block size-10 overflow-hidden rounded-lg">
                <Image src={group.art} alt="" fill sizes="40px" className="object-cover" />
              </span>
              <h2 className="text-lg font-extrabold text-white">
                {group.gameName}{" "}
                <span className="text-sm font-semibold text-[#c5ced6]">
                  {group.offers.length} {group.offers.length === 1 ? "offer" : "offers"}
                </span>
              </h2>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {group.offers.map((offer) => (
                <article key={offer.id} className="flex min-h-36 flex-col rounded-2xl border border-white/10 bg-[#171a21] p-3">
                  <p className="text-[11px] font-bold tracking-wide text-[#22d3ee] uppercase">{kindLabel[offer.kind]}</p>
                  <h3 className="mt-1 text-sm font-bold text-white">{offer.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {offer.chips.map((chip) => (
                      <span key={chip} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-[#c5ced6]">
                        {chip}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-end justify-between pt-3">
                    <p className="font-extrabold text-white">
                      {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : "Quote"}
                      {offer.priceNote ? <span className="mt-0.5 block text-[11px] font-medium text-[#c5ced6]">{offer.priceNote}</span> : null}
                    </p>
                    <Link href={offer.href} className="rounded-lg bg-[#22d3ee] px-3 py-1.5 text-sm font-bold text-[#041316]">
                      View
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))
      )}

      <section id="reviews" className="mt-10 scroll-mt-24">
        <h2 className="text-xl font-extrabold text-white">Reviews {seller.reviewCount}</h2>
        <p className="mt-3 rounded-2xl border border-white/10 bg-[#171a21] p-5 text-sm text-[#c5ced6]">No reviews yet.</p>
      </section>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
      <p className="text-2xl font-extrabold text-white">{value}</p>
      <p className="text-sm text-[#c5ced6]">{label}</p>
    </div>
  );
}
