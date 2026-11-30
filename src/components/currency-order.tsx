"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";

type OrderView = {
  id: string;
  orderId: string;
  buyerEmail: string;
  sellerEmail: string;
  sellerName: string;
  gameName: string;
  currency: string;
  server: string;
  faction: string;
  amount: number;
  deliveryMethod: string;
  deliveryTime: string;
  totalUsd: number;
  status: "held" | "delivering" | "delivered" | "released" | "disputed";
  releaseAt: string;
  payment: { label: string; state: string };
  feeRate?: number;
  feeUsd?: number;
  netUsd?: number;
};

const labels: Record<OrderView["status"], string> = {
  held: "Payment held",
  delivering: "Delivering",
  delivered: "Delivered",
  released: "Released",
  disputed: "Disputed",
};

export function CurrencyOrder({ id }: { id: string }) {
  const { user, ready } = useAuth();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState("");

  async function load(email = "") {
    const response = await fetch(`/api/marketplace?order=${id}`, { headers: email ? { "x-bfy-email": email } : {} });
    const body = await response.json();
    setOrder(body.order ?? null);
    setMissing(!body.order);
  }

  useEffect(() => {
    if (!ready) return;
    void load(user?.email ?? "");
  }, [ready, user?.email, id]);

  async function act(action: "sent" | "confirm" | "dispute") {
    if (!user || !order) return;
    setError("");
    const response = await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action, id: order.id }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not update the order.");
      return;
    }
    setOrder(body.order);
  }

  if (!ready || (!order && !missing)) return <article className="mx-auto max-w-xl px-4 pt-5 pb-10 text-[#c5ced6]">Loading order…</article>;
  if (!order) return <article className="mx-auto max-w-xl px-4 pt-5 pb-10 text-[#c5ced6]">That order was not found.</article>;
  const seller = user?.email === order.sellerEmail;
  const buyer = user?.email === order.buyerEmail;
  const open = order.status === "held" || order.status === "delivering";
  const paidOut = order.payment.state === "released";

  return (
    <article className="mx-auto w-full max-w-xl px-4 pt-5 pb-28">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Currency order</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">{order.orderId}</h1>
      <p className="mt-3"><span className="rounded-full bg-amber-300/15 px-2 py-1 text-xs font-bold text-amber-300">{labels[order.status]}</span></p>
      <section className="mt-6 rounded-2xl border border-white/10 bg-[#171a21] p-4">
        <h2 className="text-xl font-extrabold">{order.gameName} {order.currency}</h2>
        <p className="mt-2 text-sm text-[#c5ced6]">{order.amount.toLocaleString()} {order.currency} · {order.server}{order.faction ? ` · ${order.faction}` : ""} · {order.deliveryMethod}</p>
        <p className="mt-2 text-sm">Seller {order.sellerName} · {order.deliveryTime}</p>
        <p className="mt-3 text-sm text-[#c5ced6]">{order.payment.label} {paidOut ? "The hold has been released." : `The payment stays held until ${seller ? "the buyer confirms" : "you confirm"} delivery, or it releases automatically at ${new Date(order.releaseAt).toLocaleString()}.`}</p>
        <p className="mt-4 text-4xl font-extrabold"><Price usd={order.totalUsd} /></p>
        {seller && order.feeUsd != null ? (
          <p className="mt-2 text-sm text-[#c5ced6]">You keep {Math.round((1 - (order.feeRate ?? 0)) * 100)}% · site fee <Price usd={order.feeUsd} />. You receive <Price usd={order.netUsd ?? 0} />, pending until 7 days after completion.</p>
        ) : null}
        {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
        {seller && order.status === "held" ? <button type="button" onClick={() => act("sent")} className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] font-bold text-[#041316]">Mark as sent</button> : null}
        {buyer && open ? <button type="button" onClick={() => act("confirm")} className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] font-bold text-[#041316]">Confirm delivery</button> : null}
        {(buyer || seller) && open ? <button type="button" onClick={() => act("dispute")} className="mt-2 h-11 w-full cursor-pointer rounded-xl border border-rose-300/50 font-bold text-rose-200">Dispute</button> : null}
      </section>
      <p className="mt-4 text-sm"><Link href="/currency" className="text-[#22d3ee]">Back to currency</Link></p>
    </article>
  );
}
