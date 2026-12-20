"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PayoutPanel } from "@/components/payout-panel";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { coachingGames } from "@/lib/coaching";
import type { PayoutBalance } from "@/lib/payouts";

type Listing = { id: string; gameSlug: string; title: string; priceUsd: number; paused: boolean };
type Dashboard = {
  application: { status: string } | null;
  feeRate: number;
  stats: { completedSales: number; positiveRate: number; topRanked: boolean };
  balance?: PayoutBalance;
  listings: Listing[];
};

export default function CoachDeskPage() {
  const { user, ready } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  const [title, setTitle] = useState("");
  const [gameSlug, setGameSlug] = useState(coachingGames[0].slug);
  const [priceUsd, setPriceUsd] = useState("");
  const [error, setError] = useState("");

  async function load(email: string) {
    const response = await fetch("/api/coaching?view=seller", { headers: { "x-bfy-email": email } });
    setData(await response.json());
  }

  useEffect(() => {
    if (user) void load(user.email);
  }, [user]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setError("");
    const response = await fetch("/api/coaching", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "save-listing", title, gameSlug, priceUsd: Number(priceUsd) }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not save the listing.");
      return;
    }
    setTitle("");
    setPriceUsd("");
    await load(user.email);
  }

  return (
    <article className="mx-auto w-full max-w-xl px-4 pt-8 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#c4b5fd] uppercase">Coaching</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Coach dashboard</h1>
      <p className="mt-3 text-sm text-[#c5ced6]">Payout details stay on this desk. Buyers do not see them.</p>
      {!ready || (user && !data) ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {ready && !user ? <p className="mt-6 text-sm text-[#c5ced6]"><Link href="/sign-in" className="font-bold text-[#c4b5fd]">Sign in</Link> to manage listings.</p> : null}
      {data?.application ? <PayoutPanel kind="coaching" balance={data.balance} top={data.stats.topRanked} /> : null}
      {data && data.application?.status !== "approved" ? (
        <p className="mt-6 text-sm text-[#c5ced6]">You are not an approved coach yet. <Link href="/become-a-seller" className="font-bold text-[#c4b5fd]">Become a Seller</Link>.</p>
      ) : null}
      {data?.application?.status === "approved" ? (
        <>
          <form onSubmit={save} className="mt-4 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <label className="block text-sm font-semibold text-[#c5ced6]">Game
              <select value={gameSlug} onChange={(event) => setGameSlug(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white">
                {coachingGames.map((game) => <option key={game.slug} value={game.slug}>{game.name}</option>)}
              </select>
            </label>
            <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">Session title<input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white" required /></label>
            <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">Price per hour (USD)<input value={priceUsd} onChange={(event) => setPriceUsd(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white" required /></label>
            {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
            <button type="submit" className="mt-4 h-11 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">Save listing</button>
          </form>
          <ul className="mt-4 space-y-2">
            {data.listings.map((listing) => (
              <li key={listing.id} className="rounded-xl border border-white/10 px-3 py-3 text-sm text-white">
                {listing.title} · <Price usd={listing.priceUsd} /> / hour
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </article>
  );
}
