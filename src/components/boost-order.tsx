"use client";

import { useCallback, useEffect, useState } from "react";

import { OrderActions } from "@/components/order-actions";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";

type Order = {
  id: string;
  orderId: string;
  title: string;
  gameName: string;
  status: string;
  totalUsd: number;
  netUsd?: number;
  buyerEmail?: string;
};

export function BoostOrderView({ id }: { id: string }) {
  const { user, ready } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);

  const load = useCallback(() => {
    if (!ready) return;
    void fetch(`/api/marketplace?boostOrder=${encodeURIComponent(id)}`)
      .then((response) => response.json())
      .then((body) => setOrder(body.order ?? null));
  }, [id, ready]);

  useEffect(() => {
    load();
  }, [load]);

  if (!order) return <p className="mt-6 text-sm text-[#c5ced6]">{ready && !user ? "Sign in to view this order." : "Loading the order…"}</p>;
  return (
    <>
      <h1 className="mt-2 text-3xl font-extrabold text-white">{order.title}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{order.gameName} · {order.orderId} · {order.status}</p>
      <p className="mt-4 text-lg font-bold text-white"><Price usd={order.totalUsd} /></p>
      {order.netUsd != null ? <p className="mt-2 text-sm text-[#c5ced6]">You receive <Price usd={order.netUsd} /> from the service price.</p> : null}
      <OrderActions kind="boosting" order={order} onDone={load} />
    </>
  );
}
