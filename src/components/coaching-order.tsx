"use client";

import { useEffect, useState } from "react";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";

type Order = {
  id: string;
  orderId: string;
  title: string;
  status: string;
  totalUsd: number;
  payment?: { label: string };
};

export function CoachingOrderView({ id }: { id: string }) {
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    const headers: Record<string, string> = {};
    if (user) headers["x-bfy-email"] = user.email;
    void fetch(`/api/coaching?order=${id}`, { headers }).then((response) => response.json()).then((body) => setOrder(body.order ?? null));
  }, [id, user]);

  if (!order) return <p className="mt-6 text-sm text-[#c5ced6]">Loading the session…</p>;
  return (
    <>
      <h1 className="mt-2 text-3xl font-extrabold text-white">{order.title}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{order.orderId} · {order.status}</p>
      <p className="mt-4 text-lg font-bold text-white"><Price usd={order.totalUsd} /></p>
      <p className="mt-2 text-sm text-[#c5ced6]">{order.payment?.label ?? "Payment is held until you confirm the session."}</p>
    </>
  );
}
