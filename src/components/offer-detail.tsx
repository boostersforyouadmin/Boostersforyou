"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Price } from "@/components/price";
import { SellerStatus } from "@/components/seller-status";
import { useAuth } from "@/lib/auth";
import { sellerMessageHref } from "@/lib/message-link";
import type { MarketOffer } from "@/lib/buyer-market";
import { checkoutQuote, type BuyerPaymentMethod } from "@/lib/marketplace-config";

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
        {offer.screenshots && offer.screenshots.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {offer.screenshots.map((src) => (
              <a key={src} href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-white/10">
                <img src={src} alt="" className="h-24 w-full object-cover" />
              </a>
            ))}
          </div>
        ) : null}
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
        {offer.seller ? <SoldBy seller={offer.seller} kind={offer.kind} listingId={offer.id} /> : null}
      </div>
    </article>
  );
}

function BuyPanel({ offer }: { offer: MarketOffer }) {
  const { user } = useAuth();
  const router = useRouter();
  const [qty, setQty] = useState(offer.currency?.min ?? 1);
  const [raidRunId, setRaidRunId] = useState(offer.raidRuns?.[0]?.id ?? "");
  const [method, setMethod] = useState<BuyerPaymentMethod>("card");
  const [payments, setPayments] = useState<{ payments: boolean; currency: boolean; accounts: boolean } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedRun = offer.raidRuns?.find((run) => run.id === raidRunId);
  const unitPrice = selectedRun?.pricePerSlotUsd ?? offer.priceUsd ?? 0;
  const total = offer.currency ? (qty / offer.currency.per) * unitPrice : unitPrice;
  const quote = checkoutQuote(total, method);
  const closed = offer.buy === "currency" ? payments?.currency === false : offer.buy === "account" ? payments?.accounts === false : false;
  const unavailable = payments ? !payments.payments || closed : false;

  useEffect(() => {
    if (!raidRunId && offer.raidRuns?.[0]) setRaidRunId(offer.raidRuns[0].id);
  }, [offer.raidRuns, raidRunId]);

  useEffect(() => {
    void fetch("/api/stripe/config")
      .then((response) => response.json())
      .then((body) => setPayments(body))
      .catch(() => setPayments({ payments: false, currency: false, accounts: true }));
  }, []);

  async function buy() {
    setError("");
    if (unavailable) {
      setError(closed ? "Checkout coming soon" : "Payments coming soon");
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
          ? { action: "buy", listingId: offer.id, amount: qty, buyerName: user.name, method }
          : offer.buy === "boosting"
            ? { action: "buy-boost", listingId: offer.id, buyerName: user.name, method, raidRunId: selectedRun?.id }
            : offer.buy === "account"
              ? { action: "buy-account", listingId: offer.id, buyerName: user.name, method }
              : { action: "book", listingId: offer.id, buyerName: user.name, method },
      ),
    });
    const body = await response.json();
    setBusy(false);
    if (!response.ok || !body.url) {
      setError(body.error ?? (closed ? "Checkout coming soon" : "Payments coming soon"));
      return;
    }
    window.location.href = body.url;
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
      <p className="text-sm text-[#c5ced6]">Price</p>
      <p className="mt-1 text-4xl font-extrabold text-white">
        <Price usd={quote.totalUsd} />
      </p>
      <p className="mt-1 text-xs text-[#c5ced6]">
        Subtotal <Price usd={quote.subtotalUsd} /> · handling <Price usd={quote.handlingFeeUsd} /> · payment fee <Price usd={quote.paymentFeeUsd} />
      </p>
      {offer.priceNote ? <p className="mt-1 text-xs text-[#c5ced6]">{offer.priceNote}</p> : null}
      {offer.raidRuns && offer.raidRuns.length > 0 ? (
        <div className="mt-3 space-y-2">
          <p className="text-xs font-bold tracking-wide text-[#8b98a5] uppercase">Raid calendar</p>
          {offer.raidRuns.map((run) => {
            const selected = raidRunId === run.id;
            return (
              <button key={run.id} type="button" aria-pressed={selected} onClick={() => setRaidRunId(run.id)} className={`block w-full rounded-xl border px-3 py-2 text-left text-sm ${selected ? "border-[#22d3ee] text-white ring-2 ring-[#22d3ee]" : "border-white/10 text-[#c5ced6]"}`}>
                <span className="block font-semibold text-white">{run.raidName} · {run.difficulty}</span>
                <span className="block text-xs">{formatRaidWhen(run.startUtc, run.displayTimeZone)} · {run.lootType} · {run.openSlots} open {run.openSlots === 1 ? "slot" : "slots"} · ${run.pricePerSlotUsd} per slot</span>
              </button>
            );
          })}
        </div>
      ) : null}
      <label className="mt-3 block text-xs text-[#c5ced6]">
        Payment method
        <select value={method} onChange={(event) => setMethod(event.target.value as BuyerPaymentMethod)} className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-[#10141b] px-2 text-sm text-white">
          <option value="card">Card (Visa/Mastercard)</option>
          <option value="amex">Amex</option>
          <option value="apple_pay">Apple Pay</option>
          <option value="google_pay">Google Pay</option>
        </select>
      </label>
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
      <button type="button" onClick={() => void buy()} disabled={busy || unavailable} className="mt-3 h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] text-sm font-bold text-[#041316] disabled:opacity-60">
        {busy ? "Opening checkout…" : unavailable ? (closed ? "Checkout coming soon" : "Payments coming soon") : "Pay now"}
      </button>
      {error ? <p className="mt-3 text-sm text-[#c5ced6]">{error}</p> : null}
    </section>
  );
}

function formatRaidWhen(startUtc: string, timeZone: string) {
  const date = new Date(startUtc);
  if (Number.isNaN(date.getTime())) return startUtc;
  const zone = timeZone || "UTC";
  try {
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: zone, timeZoneName: "short" }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" }).format(date);
  }
}

function SoldBy({ seller, kind, listingId }: { seller: NonNullable<MarketOffer["seller"]>; kind: string; listingId: string }) {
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
      <Link href={sellerMessageHref(seller.id, { kind, id: listingId })} className="mt-2 flex h-11 w-full items-center justify-center rounded-xl border border-white/15 text-sm font-bold text-white">
        Message seller
      </Link>
    </section>
  );
}
