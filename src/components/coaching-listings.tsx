"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";

type Listing = {
  id: string;
  coachName: string;
  title: string;
  priceUsd: number;
  completedSales: number;
  positiveRate: number;
};

export function CoachingListings({ slug, name }: { slug: string; name: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [error, setError] = useState("");
  const [tip, setTip] = useState("");

  useEffect(() => {
    void fetch(`/api/coaching?game=${slug}`).then((response) => response.json()).then((body) => setListings(body.listings ?? []));
  }, [slug]);

  async function book(listing: Listing) {
    if (!user) {
      router.push("/sign-in");
      return;
    }
    setError("");
    const response = await fetch("/api/coaching", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "book", listingId: listing.id, buyerName: user.name, tipUsd: tip.trim() === "" ? undefined : Number(tip) }),
    });
    const body = await response.json();
    if (!response.ok || !body.url) {
      setError(body.error ?? "Payments coming soon");
      return;
    }
    window.location.href = body.url;
  }

  return (
    <article className="mx-auto w-full max-w-3xl px-4 pt-8 pb-24">
      <p className="text-sm text-[#c5ced6]"><Link href="/coaching" className="text-[#c4b5fd]">Coaching</Link> / {name}</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">{name} coaching</h1>
      <p className="mt-3 text-sm text-[#c5ced6]">Sessions are listed by approved coaches. Payment is held until you confirm the session.</p>
      {error ? <p className="mt-4 text-sm text-amber-300">{error}</p> : null}
      {listings === null ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {listings?.length === 0 ? (
        <p className="mt-6 text-sm text-[#c5ced6]">No coaches yet. <Link href="/become-a-seller" className="font-bold text-[#c4b5fd]">Become a Seller</Link>.</p>
      ) : null}
      <ul className="mt-6 space-y-3">
        {listings?.map((listing) => (
          <li key={listing.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-white">{listing.title}</h2>
                <p className="mt-1 text-sm text-[#c5ced6]">{listing.coachName}</p>
                <p className="mt-1 text-sm text-[#c5ced6]">
                  {listing.completedSales > 0
                    ? `${listing.completedSales} completed session${listing.completedSales === 1 ? "" : "s"} · ${Math.round(listing.positiveRate * 100)}% confirmed`
                    : "No completed sessions yet"}
                </p>
              </div>
              <p className="text-sm font-bold text-white"><Price usd={listing.priceUsd} /> / hour</p>
            </div>
            <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">Optional tip, USD
              <input value={tip} onChange={(event) => setTip(event.target.value)} inputMode="decimal" placeholder="0" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white" />
            </label>
            <button type="button" onClick={() => book(listing)} className="mt-4 h-11 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">Book</button>
          </li>
        ))}
      </ul>
    </article>
  );
}
