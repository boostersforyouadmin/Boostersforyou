"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { type CurrencyGame } from "@/lib/currency-market";
import { buyerCurrencyPriceLabel, hasCurrencyTypeChoice } from "@/lib/game-schemas";

type PublicListing = {
  id: string;
  sellerName: string;
  gameSlug: string;
  server: string;
  faction: string;
  rateUsd: number;
  stock: number;
  minOrder: number;
  deliveryMethod: string;
  deliveryTime: string;
  currencyUnit?: string;
  currencyOther?: boolean;
  completedSales: number;
  positiveRate: number;
};

function formatAmount(value: number) {
  if (value >= 1_000_000) return `${value / 1_000_000}M`.replace(/\.0M$/, "M");
  if (value >= 1000) return `${value / 1000}k`.replace(/\.0k$/, "k");
  return String(value);
}

export function CurrencyListings({ game }: { game: CurrencyGame }) {
  const { user } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<PublicListing[] | null>(null);
  const [buying, setBuying] = useState<PublicListing | null>(null);
  const [amount, setAmount] = useState(0);
  const [tip, setTip] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch(`/api/marketplace?game=${game.slug}`).then((response) => response.json()).then((body) => setListings(body.listings ?? []));
  }, [game.slug]);

  function openBuy(listing: PublicListing) {
    setBuying(listing);
    setAmount(listing.minOrder);
    setError("");
  }

  async function place() {
    if (!user) {
      router.push("/sign-in");
      return;
    }
    if (!buying) return;
    const response = await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "buy", listingId: buying.id, amount, buyerName: user.name, tipUsd: tip.trim() === "" ? undefined : Number(tip) }),
    });
    const body = await response.json();
    if (!response.ok || !body.url) {
      setError(body.error ?? "Checkout coming soon");
      return;
    }
    window.location.href = body.url;
  }

  return (
    <article className="mx-auto w-full max-w-6xl px-4 pt-5 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#c4b5fd] uppercase">Currency · {game.name}</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">{hasCurrencyTypeChoice(game.slug) ? `${game.name} currency` : `${game.name} ${game.currency}`}</h1>
      <p className="mt-3 max-w-2xl text-sm text-[#c5ced6]">Sellers set the price. Payment stays held until you confirm delivery, or it releases after 24 hours.</p>
      {listings === null ? <p className="mt-6 text-sm text-[#c5ced6]">Loading listings…</p> : null}
      {listings && listings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-6">
          <p className="text-lg font-bold text-white">No offers yet — <Link href="/become-a-seller" className="text-[#c4b5fd]">Become a Seller</Link></p>
        </div>
      ) : null}
      {listings && listings.length > 0 ? (
        <>
          <div className="mt-6 hidden overflow-hidden rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] md:block">
            <table className="w-full text-left text-sm">
              <thead className="text-[#8b98a5]">
                <tr>
                  <th className="px-3 py-3">Seller</th>
                  <th className="px-3 py-3">Rating</th>
                  <th className="px-3 py-3">Server</th>
                  <th className="px-3 py-3">Faction</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Delivery</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => (
                  <tr key={listing.id} className="border-t border-white/10">
                    <td className="px-3 py-3 font-bold text-white">{listing.sellerName}</td>
                    <td className="px-3 py-3 text-[#c4b5fd]">{rating(listing)}</td>
                    <td className="px-3 py-3">{listing.server}</td>
                    <td className="px-3 py-3">{listing.faction || "—"}</td>
                    <td className="px-3 py-3"><Price usd={listing.rateUsd} /> <span className="text-[#8b98a5]">{buyerCurrencyPriceLabel(listing.gameSlug, listing, `per ${game.perLabel}`)}</span></td>
                    <td className="px-3 py-3">{formatAmount(listing.stock)}</td>
                    <td className="px-3 py-3">{listing.deliveryMethod} · {listing.deliveryTime}</td>
                    <td className="px-3 py-3"><button type="button" onClick={() => openBuy(listing)} className="h-9 cursor-pointer rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff]">Buy</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 space-y-3 md:hidden">
            {listings.map((listing) => (
              <li key={listing.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
                <div className="flex justify-between"><span className="font-bold">{listing.sellerName}</span><span className="text-[#c4b5fd]">{rating(listing)}</span></div>
                <p className="mt-1 text-sm text-[#c5ced6]">{listing.server}{listing.faction ? ` · ${listing.faction}` : ""}</p>
                <p className="mt-1 text-sm">Stock {formatAmount(listing.stock)} · {listing.deliveryMethod} · {listing.deliveryTime}</p>
                <p className="mt-2 font-bold"><Price usd={listing.rateUsd} /> {buyerCurrencyPriceLabel(listing.gameSlug, listing, `per ${game.perLabel}`)}</p>
                <button type="button" onClick={() => openBuy(listing)} className="mt-3 h-11 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-[#ffffff]">Buy</button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {buying ? (
        <form
          className="mt-6 max-w-md rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void place();
          }}
        >
          <h2 className="text-lg font-extrabold">Buy from {buying.sellerName}</h2>
          <p className="mt-1 text-sm text-[#c5ced6]">Minimum {formatAmount(buying.minOrder)}. Payment is held in test mode. No card is charged.</p>
          <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">
            Amount
            <input type="number" min={buying.minOrder} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white" />
          </label>
          <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">
            Optional tip, USD
            <input value={tip} onChange={(event) => setTip(event.target.value)} inputMode="decimal" placeholder="0" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white" />
          </label>
          <p className="mt-3 text-2xl font-extrabold"><Price usd={(amount / game.per) * buying.rateUsd + (Number(tip) > 0 ? Number(tip) : 0)} /></p>
          {error ? <p className="mt-2 text-sm text-amber-300">{error}</p> : null}
          <button type="submit" className="mt-3 h-12 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] font-bold text-[#ffffff]">Place order</button>
        </form>
      ) : null}
    </article>
  );
}

function rating(listing: PublicListing) {
  if (listing.completedSales === 0) return "New";
  return `${Math.round(listing.positiveRate * 100)}% · ${listing.completedSales}`;
}
