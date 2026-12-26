"use client";

import { useCallback, useEffect, useState } from "react";

import { OrderActions } from "@/components/order-actions";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";

type Order = {
  id: string;
  orderId: string;
  title: string;
  status: string;
  totalUsd: number;
  buyerEmail?: string;
  sellerEmail?: string;
  tipUsd?: number;
  netUsd?: number;
  payment?: { label: string };
  optionName?: string;
  quantity?: number;
  preferredTime?: string;
  answers?: Record<string, string>;
};

export function CoachingOrderView({ id }: { id: string }) {
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [tip, setTip] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    void fetch(`/api/coaching?order=${id}`).then((response) => response.json()).then((body) => setOrder(body.order ?? null));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!order) return <p className="mt-6 text-sm text-[#c5ced6]">Loading the session…</p>;
  return (
    <>
      <h1 className="mt-2 text-3xl font-extrabold text-white">{order.title}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{order.orderId} · {order.status}</p>
      <p className="mt-4 text-lg font-bold text-white"><Price usd={order.totalUsd} /></p>
      {(order.tipUsd ?? 0) > 0 ? <p className="mt-2 text-sm text-[#c5ced6]">Tip <Price usd={order.tipUsd ?? 0} /></p> : null}
      {user && order.sellerEmail === user.email && (order.tipUsd ?? 0) > 0 ? (
        <p className="mt-1 text-sm text-[#c5ced6]">You keep the tip in full. It clears on the same schedule as the session.</p>
      ) : null}
      <p className="mt-2 text-sm text-[#c5ced6]">{order.payment?.label ?? "Payment is held until you confirm the session."}</p>
      {order.optionName ? <p className="mt-2 text-sm text-[#c5ced6]">Option: {order.optionName}{order.quantity && order.quantity > 1 ? ` × ${order.quantity}` : ""}</p> : null}
      {order.preferredTime ? <p className="mt-1 text-sm text-[#c5ced6]">Preferred time: {order.preferredTime}</p> : null}
      {order.answers && Object.keys(order.answers).length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm text-[#c5ced6]">
          {Object.entries(order.answers).map(([id, value]) => <li key={id}>{value}</li>)}
        </ul>
      ) : null}
      {error ? <p className="mt-2 text-sm text-amber-300">{error}</p> : null}
      {user && order.buyerEmail === user.email && order.status !== "disputed" && !(order.tipUsd && order.tipUsd > 0) ? (
        <form className="mt-4" onSubmit={(event) => {
          event.preventDefault();
          void fetch("/api/coaching", {
            method: "POST",
            headers: { "content-type": "application/json", "x-bfy-email": user.email },
            body: JSON.stringify({ action: "tip", id: order.id, tipUsd: Number(tip) }),
          }).then(async (response) => {
            const body = await response.json();
            if (!response.ok) {
              setError(body.error ?? "Could not add the tip.");
              return;
            }
            setTip("");
            setOrder(body.order);
          });
        }}>
          <label className="block text-sm font-semibold text-[#c5ced6]">Optional tip, USD
            <input value={tip} onChange={(event) => setTip(event.target.value)} inputMode="decimal" placeholder="0" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0b0d14] px-3 text-white" />
          </label>
          <button type="submit" className="mt-2 h-11 rounded-xl border border-[#c4b5fd]/60 px-4 text-sm font-bold text-[#c4b5fd]">Add tip</button>
        </form>
      ) : null}
      <OrderActions kind="coaching" order={order} onDone={load} />
    </>
  );
}
