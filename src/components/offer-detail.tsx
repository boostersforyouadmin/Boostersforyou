"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Price } from "@/components/price";
import { SellerStatus } from "@/components/seller-status";
import { useAuth } from "@/lib/auth";
import type { MarketOffer } from "@/lib/buyer-market";

export function OfferDetail({ kind, id }: { kind: string; id: string }) {
  const [offer, setOffer] = useState<MarketOffer | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/market?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!cancelled) setOffer(response.ok ? body.offer : null);
      })
      .catch(() => {
        if (!cancelled) setOffer(null);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, id]);

  if (offer === undefined) return <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-[#c5ced6]">Loading offer…</p>;
  if (!offer) return <p className="mx-auto max-w-6xl px-4 py-10 text-sm text-[#c5ced6]">That offer is not available.</p>;

  return (
    <article className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[minmax(0,1.4fr)_360px]">
      <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
        <p className="text-sm text-[#c5ced6]">
          <Link href="/games" className="text-[#22d3ee]">
            Games
          </Link>
          <span aria-hidden="true"> / </span>
          <Link href={`/games/${offer.gameSlug}`} className="text-[#22d3ee]">
            {offer.gameName}
          </Link>
          <span aria-hidden="true"> / </span>
          {offer.title}
        </p>
        <div className="relative mt-4 h-40 overflow-hidden rounded-xl">
          <Image src={offer.art} alt="" fill sizes="720px" className="object-cover" />
        </div>
        <p className="mt-4 text-xs font-bold tracking-[0.16em] text-[#22d3ee] uppercase">{offer.kind}</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white">{offer.title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{offer.detail}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {offer.fields.map((field) => (
            <div key={field.label} className="rounded-xl bg-[#10141b] px-3 py-2">
              <p className="text-[11px] font-bold tracking-wide text-[#8b98a5] uppercase">{field.label}</p>
              <p className="mt-1 text-sm font-semibold text-white">{field.value}</p>
            </div>
          ))}
        </div>
      </section>
      <div className="space-y-3">
        <BuyPanel offer={offer} />
        {offer.seller ? <SoldBy seller={offer.seller} title={offer.title} /> : null}
      </div>
    </article>
  );
}

function BuyPanel({ offer }: { offer: MarketOffer }) {
  const { user } = useAuth();
  const router = useRouter();
  const [qty, setQty] = useState(offer.currency?.min ?? 1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const unitPrice = offer.priceUsd ?? 0;
  const total = offer.currency ? (qty / offer.currency.per) * unitPrice : unitPrice;

  async function buy() {
    setError("");
    if (offer.buy === "account") {
      const opened = openDesk(`I want to buy this account: ${offer.title} (${offer.gameName}).`);
      setError(opened ? "Seller checkout for accounts opens in the site chat." : "Account checkout is not connected on this page yet. Use the chat button to ask the desk.");
      return;
    }
    if (!user) {
      router.push("/sign-in");
      return;
    }
    setBusy(true);
    const path = offer.buy === "coaching" ? "/api/coaching" : "/api/marketplace";
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify(
        offer.buy === "currency"
          ? { action: "buy", listingId: offer.id, amount: qty, buyerName: user.name }
          : offer.buy === "boosting"
            ? { action: "buy-boost", listingId: offer.id, buyerName: user.name }
            : { action: "book", listingId: offer.id, buyerName: user.name },
      ),
    });
    const body = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(body.error ?? "Could not place the order.");
      return;
    }
    const next = offer.buy === "currency" ? `/currency/orders/${body.order.id}` : offer.buy === "boosting" ? `/boosting/orders/${body.order.id}` : `/coaching/orders/${body.order.id}`;
    router.push(next);
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
      <p className="text-sm text-[#c5ced6]">Price</p>
      <p className="mt-1 text-4xl font-extrabold text-white">
        <Price usd={offer.currency ? total : unitPrice} />
      </p>
      {offer.priceNote ? <p className="mt-1 text-xs text-[#c5ced6]">{offer.priceNote}</p> : null}
      <div className="mt-4 flex items-center justify-between rounded-xl bg-[#10141b] px-2 py-1">
        <button type="button" onClick={() => setQty((value) => Math.max(offer.currency?.min ?? 1, value - (offer.currency?.min ?? 1)))} className="grid size-9 cursor-pointer place-items-center rounded-lg text-lg text-white" aria-label="Decrease quantity">
          −
        </button>
        <span className="text-sm font-bold text-white">{qty}</span>
        <button
          type="button"
          onClick={() => setQty((value) => Math.min(offer.currency?.stock ?? 1, value + (offer.currency?.min ?? 1)))}
          className="grid size-9 cursor-pointer place-items-center rounded-lg text-lg text-white"
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>
      <button type="button" onClick={() => void buy()} disabled={busy} className="mt-3 h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] text-sm font-bold text-[#041316] disabled:opacity-60">
        {busy ? "Placing order…" : "Buy now"}
      </button>
      {error ? <p className="mt-3 text-sm text-[#c5ced6]">{error}</p> : null}
    </section>
  );
}

function SoldBy({ seller, title }: { seller: NonNullable<MarketOffer["seller"]>; title: string }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
      <p className="text-[11px] font-bold tracking-[0.16em] text-[#8b98a5]">SOLD BY</p>
      <Link href={`/sellers/${seller.id}`} className="mt-3 flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-[#22d3ee] text-sm font-bold text-[#041316]">
          {seller.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("")}
        </span>
        <span>
          <span className="block font-bold text-[#22d3ee]">{seller.name}</span>
          <SellerStatus presence={seller.presence} lastSeenLabel={seller.lastSeenLabel} />
          <span className="block text-xs text-[#c5ced6]">{seller.positiveLabel ?? "No rating yet"}</span>
        </span>
      </Link>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-[#10141b] px-3 py-2">
          <p className="text-lg font-extrabold text-white">{seller.positiveLabel ? seller.positiveLabel.replace(" positive", "") : "—"}</p>
          <p className="text-[11px] text-[#c5ced6]">Rating</p>
        </div>
        <div className="rounded-xl bg-[#10141b] px-3 py-2">
          <p className="text-lg font-extrabold text-white">{seller.completed}</p>
          <p className="text-[11px] text-[#c5ced6]">Completed orders</p>
        </div>
      </div>
      <Link href={`/sellers/${seller.id}`} className="mt-3 flex h-11 items-center justify-center rounded-xl bg-[#22d3ee] text-sm font-bold text-[#041316]">
        View profile
      </Link>
      <button
        type="button"
        onClick={() => openDesk(`Question about ${title} from ${seller.name}.`)}
        className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-white/15 text-sm font-bold text-white"
      >
        Message seller
      </button>
      <p className="mt-2 text-xs leading-5 text-[#8b98a5]">Seller chat is not connected. This opens the site chat.</p>
    </section>
  );
}

function openDesk(text: string) {
  const crisp = (window as unknown as { $crisp?: { push: (args: unknown[]) => void } }).$crisp;
  if (!crisp) return false;
  crisp.push(["set", "message:text", [text]]);
  crisp.push(["do", "chat:open"]);
  return true;
}
