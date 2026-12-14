"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

export default function PayoutRefreshPage() {
  const { user, ready } = useAuth();
  const [message, setMessage] = useState("Opening Stripe again…");

  useEffect(() => {
    if (!ready || !user) return;
    void fetch("/api/stripe/connect", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "onboard" }),
    })
      .then((response) => response.json())
      .then((body) => {
        if (body.url) {
          window.location.href = body.url;
          return;
        }
        setMessage(body.error ?? "Payments coming soon");
      })
      .catch(() => setMessage("Could not open Stripe."));
  }, [ready, user]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-3xl font-extrabold text-white">Set up payouts</h1>
      <p className="mt-3 text-sm text-[#c5ced6]">{ready && !user ? "Sign in to continue Stripe setup." : message}</p>
      <Link href="/seller" className="mt-6 inline-flex h-11 items-center text-sm font-bold text-[#22d3ee]">
        Back to the seller desk
      </Link>
    </div>
  );
}
