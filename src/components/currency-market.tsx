"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { type CurrencyGame } from "@/lib/currency-market";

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
  completedSales: number;
  positiveRate: number;
};

function formatAmount(value: number) {
  if (value >= 1_000_000) return `${value / 1_000_000}M`.replace(/\.0M$/, "M");
  if (value >= 1000) return `${value / 1000}k`.replace(/\.0k$/, "k");
  return String(value);
}

export function CurrencyGrid({ games, query = "" }: { games: CurrencyGame[]; query?: string }) {
  const needle = query.trim().toLowerCase();
  const visible = games.filter((game) => needle.length === 0 || `${game.name} ${game.currency}`.toLowerCase().includes(needle));
  const [listings, setListings] = useState<PublicListing[] | null>(null);

  useEffect(() => {
    void fetch("/api/marketplace").then((response) => response.json()).then((body) => setListings(body.listings ?? []));
  }, []);

  return (
    <>
    {visible.length === 0 ? <p className="mt-6 text-sm text-[#c5ced6]">No games match that search.</p> : null}
    <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {visible.map((game) => {
        const offers = (listings ?? []).filter((listing) => listing.gameSlug === game.slug);
        const cheapest = offers.length ? Math.min(...offers.map((listing) => listing.rateUsd)) : null;
        return (
          <li key={game.slug}>
            <Link href={`/currency/${game.slug}`} className="block overflow-hidden rounded-2xl border border-white/10 bg-[#171a21]">
              <span className="relative block aspect-[16/10]">
                <Image src={game.art} alt="" fill sizes="(max-width: 768px) 46vw, 22vw" className="object-cover" />
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f1115] via-[#0f1115]/20 to-[#0f1115]/25" />
              </span>
              <span className="block px-3 py-3">
                <span className="block font-bold text-white">{game.name}</span>
                <span className="mt-1 block text-sm text-[#c5ced6]">{game.currency}</span>
                <span className="mt-2 block text-sm font-bold text-white">
                  {cheapest == null ? "No sellers yet" : <>From <Price usd={cheapest} /> per {game.perLabel}</>}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
    </>
  );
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
    if (!response.ok) {
      setError(body.error ?? "Could not place the order.");
      return;
    }
    router.push(`/currency/orders/${body.order.id}`);
  }

  return (
    <article className="mx-auto w-full max-w-6xl px-4 pt-5 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Currency · {game.name}</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">{game.name} {game.currency}</h1>
      <p className="mt-3 max-w-2xl text-sm text-[#c5ced6]">Sellers set the price. Payment stays held until you confirm delivery, or it releases after 24 hours.</p>
      {listings === null ? <p className="mt-6 text-sm text-[#c5ced6]">Loading listings…</p> : null}
      {listings && listings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#171a21] p-6">
          <p className="text-lg font-bold text-white">No sellers yet — <Link href="/apply?role=currency" className="text-[#22d3ee]">become a seller</Link></p>
        </div>
      ) : null}
      {listings && listings.length > 0 ? (
        <>
          <div className="mt-6 hidden overflow-hidden rounded-2xl border border-white/10 bg-[#171a21] md:block">
            <table className="w-full text-left text-sm">
              <thead className="text-[#8b98a5]">
                <tr>
                  <th className="px-3 py-3">Seller</th>
                  <th className="px-3 py-3">Rating</th>
                  <th className="px-3 py-3">Server</th>
                  <th className="px-3 py-3">Faction</th>
                  <th className="px-3 py-3">Price per {game.perLabel}</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Delivery</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => (
                  <tr key={listing.id} className="border-t border-white/10">
                    <td className="px-3 py-3 font-bold text-white">{listing.sellerName}</td>
                    <td className="px-3 py-3 text-[#22d3ee]">{rating(listing)}</td>
                    <td className="px-3 py-3">{listing.server}</td>
                    <td className="px-3 py-3">{listing.faction || "—"}</td>
                    <td className="px-3 py-3"><Price usd={listing.rateUsd} /></td>
                    <td className="px-3 py-3">{formatAmount(listing.stock)}</td>
                    <td className="px-3 py-3">{listing.deliveryMethod} · {listing.deliveryTime}</td>
                    <td className="px-3 py-3"><button type="button" onClick={() => openBuy(listing)} className="h-9 cursor-pointer rounded-lg bg-[#22d3ee] px-3 text-sm font-bold text-[#041316]">Buy</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 space-y-3 md:hidden">
            {listings.map((listing) => (
              <li key={listing.id} className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
                <div className="flex justify-between"><span className="font-bold">{listing.sellerName}</span><span className="text-[#22d3ee]">{rating(listing)}</span></div>
                <p className="mt-1 text-sm text-[#c5ced6]">{listing.server}{listing.faction ? ` · ${listing.faction}` : ""}</p>
                <p className="mt-1 text-sm">Stock {formatAmount(listing.stock)} · {listing.deliveryMethod} · {listing.deliveryTime}</p>
                <p className="mt-2 font-bold"><Price usd={listing.rateUsd} /> per {game.perLabel}</p>
                <button type="button" onClick={() => openBuy(listing)} className="mt-3 h-11 w-full cursor-pointer rounded-xl bg-[#22d3ee] text-sm font-bold text-[#041316]">Buy</button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {buying ? (
        <form
          className="mt-6 max-w-md rounded-2xl border border-white/10 bg-[#171a21] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void place();
          }}
        >
          <h2 className="text-lg font-extrabold">Buy from {buying.sellerName}</h2>
          <p className="mt-1 text-sm text-[#c5ced6]">Minimum {formatAmount(buying.minOrder)}. Payment is held in test mode. No card is charged.</p>
          <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">
            Amount
            <input type="number" min={buying.minOrder} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" />
          </label>
          <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">
            Optional tip, USD
            <input value={tip} onChange={(event) => setTip(event.target.value)} inputMode="decimal" placeholder="0" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" />
          </label>
          <p className="mt-3 text-2xl font-extrabold"><Price usd={(amount / game.per) * buying.rateUsd + (Number(tip) > 0 ? Number(tip) : 0)} /></p>
          {error ? <p className="mt-2 text-sm text-amber-300">{error}</p> : null}
          <button type="submit" className="mt-3 h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] font-bold text-[#041316]">Place order</button>
        </form>
      ) : null}
    </article>
  );
}

function rating(listing: PublicListing) {
  if (listing.completedSales === 0) return "New";
  return `${Math.round(listing.positiveRate * 100)}% · ${listing.completedSales}`;
}
