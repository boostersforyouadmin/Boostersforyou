"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { PayoutPanel } from "@/components/payout-panel";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { PAYOUT } from "@/lib/marketplace-config";
import type { PayoutBalance } from "@/lib/payouts";

type Job = {
  id: string;
  gameName: string;
  summary: string;
  priceUsd: number;
  status: "open" | "claimed" | "completed";
  offerUsd?: number | null;
  payoutUsd?: number;
  tipUsd?: number;
};

type Desk = {
  application: { status: string } | null;
  keepRate: number;
  balance: PayoutBalance;
  jobs: Job[];
};

export function BoosterDesk() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<Desk | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && !user) router.replace("/sign-in?next=/booster");
  }, [ready, user, router]);

  async function load(email: string) {
    const response = await fetch("/api/boosting", { headers: { "x-bfy-email": email } });
    setData(await response.json());
  }

  useEffect(() => {
    if (user) void load(user.email);
  }, [user]);

  async function act(action: "claim" | "complete", id: string) {
    if (!user) return;
    setError("");
    const response = await fetch("/api/boosting", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action, id }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not update the order.");
      return;
    }
    setData(body);
  }

  const approved = data?.application?.status === "approved";

  return (
    <article className="mx-auto w-full max-w-3xl px-4 pt-8 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#c4b5fd] uppercase">Boosting</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Booster dashboard</h1>
      {!ready || !user || (user && !data) ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {data?.application ? <PayoutPanel kind="boosting" balance={data.balance} top={data.keepRate === PAYOUT.seller.topKeep} /> : null}
      {data && !approved ? (
        <p className="mt-6 text-sm text-[#c5ced6]">
          {data.application?.status === "pending" ? "Your application is pending." : data.application?.status === "rejected" ? "Your application was rejected." : "You are not an approved booster yet."}{" "}
          {data.application?.status === "pending" ? null : <Link href="/become-a-seller" className="font-bold text-[#c4b5fd]">Become a Seller</Link>}
        </p>
      ) : null}
      {approved && data ? (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-white">Open orders</h2>
          <p className="mt-1 text-sm text-[#c5ced6]">Your share of the customer price is shown before you claim.</p>
          {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
          <ul className="mt-3 space-y-2">
            {data.jobs.filter((job) => job.status === "open" || job.status === "claimed").map((job) => (
              <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 py-3 text-sm">
                <span className="text-white">
                  {job.gameName} · {job.summary}
                  <span className="mt-1 block text-[#c5ced6]">Customer price <Price usd={job.priceUsd} /> · your payout <Price usd={job.offerUsd ?? job.payoutUsd ?? 0} />{(job.tipUsd ?? 0) > 0 ? <> · tip <Price usd={job.tipUsd ?? 0} />, kept in full</> : null}</span>
                </span>
                {job.status === "open" ? (
                  <button type="button" onClick={() => act("claim", job.id)} className="h-10 cursor-pointer rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff]">Claim</button>
                ) : (
                  <button type="button" onClick={() => act("complete", job.id)} className="h-10 cursor-pointer rounded-lg border border-white/15 px-3 text-sm font-bold text-white">Mark complete</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
