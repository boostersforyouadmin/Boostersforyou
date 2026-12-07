"use client";

import { useEffect, useState } from "react";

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
};

export function BoostOrderView({ id }: { id: string }) {
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    const headers: Record<string, string> = {};
    if (user) headers["x-bfy-email"] = user.email;
    void fetch(`/api/marketplace?boostOrder=${encodeURIComponent(id)}`, { headers })
      .then((response) => response.json())
      .then((body) => setOrder(body.order ?? null));
  }, [id, user]);

  if (!order) return <p className="mt-6 text-sm text-[#c5ced6]">Loading the order…</p>;
  return (
    <>
      <h1 className="mt-2 text-3xl font-extrabold text-white">{order.title}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{order.gameName} · {order.orderId} · {order.status}</p>
      <p className="mt-4 text-lg font-bold text-white"><Price usd={order.totalUsd} /></p>
      {order.netUsd != null ? <p className="mt-2 text-sm text-[#c5ced6]">You receive <Price usd={order.netUsd} /> from the service price.</p> : null}
    </>
  );
}
