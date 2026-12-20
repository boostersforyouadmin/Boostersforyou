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
  status: "pending_payment" | "paid" | "in_progress" | "delivered" | "completed" | "refunded" | "disputed" | "held" | "delivering" | "released";
  releaseAt: string;
  payment: { label: string; state: string };
  feeRate?: number;
  feeUsd?: number;
  netUsd?: number;
  tipUsd?: number;
};

const labels: Record<OrderView["status"], string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  in_progress: "In progress",
  completed: "Completed",
  refunded: "Refunded",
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
  const [tip, setTip] = useState("");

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

  async function actTip() {
    if (!user || !order) return;
    setError("");
    const response = await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "tip", id: order.id, tipUsd: Number(tip) }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not add the tip.");
      return;
    }
    setTip("");
    setOrder(body.order);
  }

  if (!ready || (!order && !missing)) return <article className="mx-auto max-w-xl px-4 pt-5 pb-10 text-[#c5ced6]">Loading order…</article>;
  if (!order) return <article className="mx-auto max-w-xl px-4 pt-5 pb-10 text-[#c5ced6]">That order was not found.</article>;
  const seller = user?.email === order.sellerEmail;
  const buyer = user?.email === order.buyerEmail;
  const open = order.status === "held" || order.status === "delivering" || order.status === "paid" || order.status === "in_progress" || order.status === "delivered";
  const paidOut = order.payment.state === "released";

  return (
    <article className="mx-auto w-full max-w-xl px-4 pt-5 pb-28">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#c4b5fd] uppercase">Currency order</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">{order.orderId}</h1>
      <p className="mt-3"><span className="rounded-full bg-amber-300/15 px-2 py-1 text-xs font-bold text-amber-300">{labels[order.status]}</span></p>
      <section className="mt-6 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
        <h2 className="text-xl font-extrabold">{order.gameName} {order.currency}</h2>
        <p className="mt-2 text-sm text-[#c5ced6]">{order.amount.toLocaleString()} {order.currency} · {order.server}{order.faction ? ` · ${order.faction}` : ""} · {order.deliveryMethod}</p>
        <p className="mt-2 text-sm">Seller {order.sellerName} · {order.deliveryTime}</p>
        <p className="mt-3 text-sm text-[#c5ced6]">{order.payment.label} {paidOut ? "The hold has been released." : `The payment stays held until ${seller ? "the buyer confirms" : "you confirm"} delivery, or it releases automatically at ${new Date(order.releaseAt).toLocaleString()}.`}</p>
        <p className="mt-4 text-4xl font-extrabold"><Price usd={order.totalUsd} /></p>
        {seller && order.feeUsd != null ? (
          <p className="mt-2 text-sm text-[#c5ced6]">You keep {Math.round((1 - (order.feeRate ?? 0)) * 100)}% of the sale · site fee <Price usd={order.feeUsd} />. You receive <Price usd={order.netUsd ?? 0} />{(order.tipUsd ?? 0) > 0 ? <> plus a <Price usd={order.tipUsd ?? 0} /> tip, which you keep in full</> : null}. Earnings stay pending until 7 days after completion.</p>
        ) : null}
        {(order.tipUsd ?? 0) > 0 ? <p className="mt-2 text-sm text-[#c5ced6]">Tip <Price usd={order.tipUsd ?? 0} /></p> : null}
        {buyer && order.status !== "disputed" && !(order.tipUsd && order.tipUsd > 0) ? (
          <form className="mt-4" onSubmit={(event) => { event.preventDefault(); void actTip(); }}>
            <label className="block text-sm font-semibold text-[#c5ced6]">Optional tip, USD
              <input value={tip} onChange={(event) => setTip(event.target.value)} inputMode="decimal" placeholder="0" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white" />
            </label>
            <button type="submit" className="mt-2 h-11 w-full cursor-pointer rounded-xl border border-[#c4b5fd]/60 text-sm font-bold text-[#c4b5fd]">Add tip</button>
          </form>
        ) : null}
        {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
        {seller && (order.status === "held" || order.status === "paid") ? <button type="button" onClick={() => act("sent")} className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] font-bold text-[#ffffff]">Mark as sent</button> : null}
        {buyer && open ? <button type="button" onClick={() => act("confirm")} className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] font-bold text-[#ffffff]">Confirm delivery</button> : null}
        {(buyer || seller) && open ? <button type="button" onClick={() => act("dispute")} className="mt-2 h-11 w-full cursor-pointer rounded-xl border border-rose-300/50 font-bold text-rose-200">Dispute</button> : null}
      </section>
      <p className="mt-4 text-sm"><Link href="/currency" className="text-[#c4b5fd]">Back to currency</Link></p>
    </article>
  );
}
