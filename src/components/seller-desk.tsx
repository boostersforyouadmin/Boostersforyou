"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { type CurrencyGame } from "@/lib/currency-market";
import { SELLER_COMMISSION } from "@/lib/marketplace-config";

type Listing = {
  id: string;
  gameSlug: string;
  server: string;
  faction: string;
  rateUsd: number;
  stock: number;
  minOrder: number;
  deliveryMethod: string;
  deliveryTime: string;
  paused: boolean;
};

type Order = {
  id: string;
  orderId: string;
  gameName: string;
  status: string;
  totalUsd: number;
  feeUsd: number;
  netUsd: number;
  feeRate: number;
};

type Dashboard = {
  application: { status: string } | null;
  feeRate: number;
  stats: { completedSales: number; positiveRate: number; topRanked: boolean };
  listings: Listing[];
  orders: Order[];
};

type FormState = {
  id: string;
  gameSlug: string;
  server: string;
  faction: string;
  rateUsd: string;
  stock: string;
  minOrder: string;
  deliveryMethod: string;
  deliveryTime: string;
};

function blankForm(game: CurrencyGame): FormState {
  return {
    id: "",
    gameSlug: game.slug,
    server: game.servers[0]?.label ?? "",
    faction: game.factions?.[0]?.label ?? "",
    rateUsd: "",
    stock: "",
    minOrder: "",
    deliveryMethod: game.delivery[0] ?? "Mail",
    deliveryTime: "15 min",
  };
}

export function SellerDesk({ games }: { games: CurrencyGame[] }) {
  const { user, ready } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  const [form, setForm] = useState<FormState>(() => blankForm(games[0]));
  const [error, setError] = useState("");

  async function load(email: string) {
    const response = await fetch("/api/marketplace?view=seller", { headers: { "x-bfy-email": email } });
    setData(await response.json());
  }

  useEffect(() => {
    if (user) void load(user.email);
  }, [user]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setError("");
    const response = await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({
        action: "save-listing",
        id: form.id || undefined,
        gameSlug: form.gameSlug,
        server: form.server,
        faction: form.faction,
        rateUsd: Number(form.rateUsd),
        stock: Number(form.stock),
        minOrder: Number(form.minOrder),
        deliveryMethod: form.deliveryMethod,
        deliveryTime: form.deliveryTime,
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not save the listing.");
      return;
    }
    setForm(blankForm(games.find((item) => item.slug === form.gameSlug) ?? games[0]));
    await load(user.email);
  }

  async function pause(listing: Listing) {
    if (!user) return;
    await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "pause-listing", id: listing.id, paused: !listing.paused }),
    });
    await load(user.email);
  }

  const released = (data?.orders ?? []).filter((order) => order.status === "released" || order.status === "delivered");
  const gross = released.reduce((sum, order) => sum + order.totalUsd, 0);
  const fees = released.reduce((sum, order) => sum + order.feeUsd, 0);
  const net = released.reduce((sum, order) => sum + order.netUsd, 0);
  const game = games.find((item) => item.slug === form.gameSlug) ?? games[0];

  function chooseGame(slug: string) {
    const next = games.find((item) => item.slug === slug) ?? games[0];
    setForm({ ...blankForm(next), id: form.id, rateUsd: form.rateUsd, stock: form.stock, minOrder: form.minOrder, deliveryTime: form.deliveryTime });
  }

  return (
    <article className="mx-auto w-full max-w-5xl px-4 pt-5 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Seller</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">My listings</h1>
      {!ready || (user && !data) ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {ready && !user ? <p className="mt-6"><Link href="/sign-in" className="font-bold text-[#22d3ee]">Sign in</Link> to open your seller desk.</p> : null}
      {data && data.application?.status !== "approved" ? (
        <p className="mt-6 text-sm text-[#c5ced6]">
          {data.application?.status === "pending" ? "Your application is pending." : data.application?.status === "rejected" ? "Your application was rejected." : "You are not an approved seller yet."}{" "}
          {data.application?.status === "pending" ? null : <Link href="/currency/become-a-seller" className="font-bold text-[#22d3ee]">Apply</Link>}
        </p>
      ) : null}
      {data?.application?.status === "approved" ? (
        <>
          <p className="mt-3 text-sm text-[#c5ced6]">
            Your fee is {Math.round(data.feeRate * 100)}%. {data.stats.topRanked ? "You are top-ranked." : `Top-ranked sellers (${SELLER_COMMISSION.topRankedMinSales}+ completed sales and ${Math.round(SELLER_COMMISSION.topRankedMinPositive * 100)}%+ positive) pay ${Math.round(SELLER_COMMISSION.topRankedRate * 100)}%.`} Buyers do not see this fee.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#171a21] p-4"><p className="text-xs text-[#8b98a5]">Sales</p><p className="text-2xl font-extrabold"><Price usd={gross} /></p></div>
            <div className="rounded-2xl border border-white/10 bg-[#171a21] p-4"><p className="text-xs text-[#8b98a5]">Site fee</p><p className="text-2xl font-extrabold"><Price usd={fees} /></p></div>
            <div className="rounded-2xl border border-white/10 bg-[#171a21] p-4"><p className="text-xs text-[#8b98a5]">You receive</p><p className="text-2xl font-extrabold"><Price usd={net} /></p></div>
          </div>
          <ul className="mt-6 space-y-2">
            {data.listings.length === 0 ? <li className="text-sm text-[#c5ced6]">No listings yet.</li> : null}
            {data.listings.map((listing) => (
              <li key={listing.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#171a21] px-3 py-3 text-sm">
                <span>{games.find((item) => item.slug === listing.gameSlug)?.name} · {listing.server} {listing.faction} · <Price usd={listing.rateUsd} /> · stock {listing.stock}{listing.paused ? " · paused" : ""}</span>
                <span className="flex gap-2">
                  <button type="button" onClick={() => setForm({ id: listing.id, gameSlug: listing.gameSlug, server: listing.server, faction: listing.faction, rateUsd: String(listing.rateUsd), stock: String(listing.stock), minOrder: String(listing.minOrder), deliveryMethod: listing.deliveryMethod, deliveryTime: listing.deliveryTime })} className="cursor-pointer text-[#22d3ee]">Edit</button>
                  <button type="button" onClick={() => pause(listing)} className="cursor-pointer text-[#22d3ee]">{listing.paused ? "Resume" : "Pause"}</button>
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-4 space-y-2 text-sm text-[#c5ced6]">
            {data.orders.map((order) => (
              <li key={order.id}><Link href={`/currency/orders/${order.id}`} className="text-[#22d3ee]">{order.orderId}</Link> · {order.gameName} · {order.status} · fee <Price usd={order.feeUsd} /> · you receive <Price usd={order.netUsd} /></li>
            ))}
          </ul>
          <form onSubmit={save} className="mt-6 rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <h2 className="text-lg font-extrabold">{form.id ? "Edit listing" : "Add a listing"}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-[#c5ced6]">Game
                <select value={form.gameSlug} onChange={(event) => chooseGame(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white">
                  {games.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
              </label>
              <ChoiceField label="Server / region" value={form.server} options={game.servers.map((item) => item.label)} onChange={(server) => setForm({ ...form, server })} />
              {game.factions?.length ? <ChoiceField label="Faction" value={form.faction} options={game.factions.map((item) => item.label)} onChange={(faction) => setForm({ ...form, faction })} /> : null}
              <label className="text-sm font-semibold text-[#c5ced6]">Price per {game.perLabel}, USD<input value={form.rateUsd} onChange={(event) => setForm({ ...form, rateUsd: event.target.value })} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required /></label>
              <label className="text-sm font-semibold text-[#c5ced6]">Stock<input value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required /></label>
              <label className="text-sm font-semibold text-[#c5ced6]">Minimum order<input value={form.minOrder} onChange={(event) => setForm({ ...form, minOrder: event.target.value })} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required /></label>
              <label className="text-sm font-semibold text-[#c5ced6]">Delivery method
                <select value={form.deliveryMethod} onChange={(event) => setForm({ ...form, deliveryMethod: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white">
                  {withCurrent(game.delivery, form.deliveryMethod).map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#c5ced6]">Delivery time<input value={form.deliveryTime} onChange={(event) => setForm({ ...form, deliveryTime: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required /></label>
            </div>
            {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
            <button type="submit" className="mt-4 h-11 cursor-pointer rounded-xl bg-[#22d3ee] px-4 font-bold text-[#041316]">{form.id ? "Save listing" : "Post listing"}</button>
          </form>
        </>
      ) : null}
    </article>
  );
}

function withCurrent(options: string[], current: string) {
  if (!current || options.includes(current)) return options;
  return [current, ...options];
}

function ChoiceField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  if (options.length === 0) {
    return (
      <label className="text-sm font-semibold text-[#c5ced6]">{label}
        <input value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required />
      </label>
    );
  }
  return (
    <label className="text-sm font-semibold text-[#c5ced6]">{label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white">
        {withCurrent(options, value).map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
  );
}
