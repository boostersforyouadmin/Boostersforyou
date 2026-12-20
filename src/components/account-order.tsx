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
  buyerEmail?: string;
  privateNote?: string;
  deliveryMode?: string;
};

export function AccountOrderView({ id }: { id: string }) {
  const { user, ready } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);

  const load = useCallback(() => {
    if (!ready) return;
    if (!user) {
      setOrder(null);
      return;
    }
    void fetch(`/api/marketplace?accountOrder=${encodeURIComponent(id)}`)
      .then((response) => response.json())
      .then((body) => setOrder(body.order ?? null));
  }, [id, ready, user]);

  useEffect(() => {
    load();
  }, [load]);

  if (!ready || order === undefined) return <p className="mt-6 text-sm text-[#c5ced6]">Loading the order…</p>;
  if (!user) return <p className="mt-6 text-sm text-[#c5ced6]">Sign in to view this order.</p>;
  if (!order) return <p className="mt-6 text-sm text-[#c5ced6]">That order is not available.</p>;
  return (
    <>
      <h1 className="mt-2 text-3xl font-extrabold text-white">{order.title}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{order.gameName} · {order.orderId} · {order.status}</p>
      <p className="mt-4 text-lg font-bold text-white"><Price usd={order.totalUsd} /></p>
      {order.privateNote ? (
        <section className="mt-4 rounded-2xl border border-[#c4b5fd]/40 bg-[rgba(255,255,255,0.045)] p-4">
          <p className="text-xs font-bold tracking-wide text-[#c4b5fd] uppercase">Delivery details</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#f8fafc]">{order.privateNote}</p>
        </section>
      ) : order.deliveryMode === "instant" ? (
        <p className="mt-4 text-sm text-[#c5ced6]">Instant delivery is ready. The seller did not leave extra details.</p>
      ) : null}
      <OrderActions kind="accounts" order={order} onDone={load} />
    </>
  );
}
