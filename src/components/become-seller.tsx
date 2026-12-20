"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { listGameSchemas } from "@/lib/game-schemas";
import { feePercent, keepPercent, PAYOUT } from "@/lib/marketplace-config";

const fee = feePercent(PAYOUT.seller.keep);
const topFee = feePercent(PAYOUT.seller.topKeep);
const keep = keepPercent(PAYOUT.seller.keep);
const topKeep = keepPercent(PAYOUT.seller.topKeep);
const gameCount = listGameSchemas().length;

export function BecomeSeller() {
  const auth = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (auth.user?.name) setName(auth.user.name);
  }, [auth.user?.name]);

  useEffect(() => {
    if (auth.ready && auth.user?.seller) router.replace("/seller");
  }, [auth.ready, auth.user?.seller, router]);

  async function activate(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!agreed) {
      setError("Agree to the seller agreement first.");
      return;
    }
    setSending(true);
    try {
      const response = await fetch("/api/marketplace", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "register-seller", name, agreed: true }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not activate selling.");
      await auth.refresh();
      router.push("/seller");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not activate selling.");
    } finally {
      setSending(false);
    }
  }

  if (!auth.ready || auth.user?.seller) {
    return <p className="px-4 py-16 text-sm text-[#c5ced6]">Loading…</p>;
  }

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 pb-28">
      <p className="text-xs font-bold tracking-[0.18em] text-[#c4b5fd]">SELL</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Become a Seller</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#c5ced6]">
        Sell boosting, accounts, currency, or coaching across all {gameCount} games. You keep {keep}%. After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating, the fee drops from {fee}% to {topFee}% and you keep {topKeep}%. Tips are yours in full. Payouts go through Stripe Connect.
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {["Boosting, accounts, currency, and coaching", `List any of the ${gameCount} games`, `${fee}% fee, ${topFee}% after ${PAYOUT.seller.topMinSales}+ sales in a category`, "Tips paid to you in full"].map((item) => (
          <li key={item} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-4 py-3 text-sm text-white">{item}</li>
        ))}
      </ul>
      {auth.user ? (
        <form onSubmit={activate} className="mt-8 rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
          <h2 className="text-xl font-extrabold text-white">Activate Seller Account</h2>
          <p className="mt-2 text-sm text-[#c5ced6]">Your buyer account stays. This turns on selling for all four categories.</p>
          <label className="mt-4 block text-sm text-[#c5ced6]">
            Seller display name
            <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-white" required />
          </label>
          <label className="mt-4 flex items-start gap-2 text-sm text-[#c5ced6]">
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-1" />
            <span>I agree to the <Link href="/agreement" className="font-bold text-[#c4b5fd]">Seller Agreement</Link>.</span>
          </label>
          {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
          <button type="submit" disabled={sending} className="mt-4 h-11 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
            {sending ? "Activating…" : "Activate Seller Account"}
          </button>
        </form>
      ) : (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/sign-up?role=seller" className="inline-flex h-12 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-5 text-sm font-bold text-[#ffffff]">
            Create Seller Account
          </Link>
          <Link href="/sign-in?next=/become-a-seller" className="inline-flex h-12 items-center justify-center rounded-xl border border-white/15 px-5 text-sm font-bold text-white">
            Sign in to activate selling
          </Link>
        </div>
      )}
    </article>
  );
}
