"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

export default function PayoutReturnPage() {
  const { user, ready } = useAuth();
  const [message, setMessage] = useState("Checking Stripe…");

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setMessage("Sign in to finish payout setup.");
      return;
    }
    void fetch("/api/stripe/connect", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "status" }),
    })
      .then((response) => response.json())
      .then((body) => {
        setMessage(body.connect?.ready ? "Charges and payouts are enabled. You can receive orders." : "Stripe still needs a few details. Use Set up payouts on the seller desk to continue.");
      })
      .catch(() => setMessage("Could not refresh the Stripe account."));
  }, [ready, user]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Payouts</p>
      <h1 className="mt-2 text-3xl font-extrabold text-white">Stripe account</h1>
      <p className="mt-3 text-sm text-[#c5ced6]">{message}</p>
      <Link href="/seller" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
        Back to the seller desk
      </Link>
    </div>
  );
}
