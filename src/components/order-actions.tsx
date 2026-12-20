"use client";

import { useState } from "react";

import { useAuth } from "@/lib/auth";

const openStatuses = new Set(["paid", "in_progress", "held", "delivering"]);

export function OrderActions({
  kind,
  order,
  onDone,
}: {
  kind: "accounts" | "boosting" | "coaching";
  order: { id: string; status: string; buyerEmail?: string };
  onDone: () => void;
}) {
  const { user } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user || !order.buyerEmail || user.email !== order.buyerEmail) return null;
  if (!openStatuses.has(order.status)) return null;

  async function act(action: "confirm" | "dispute") {
    setBusy(true);
    setError("");
    const path = kind === "coaching" ? "/api/coaching" : "/api/marketplace";
    const name = kind === "accounts" ? `account-${action}` : kind === "boosting" ? `boost-${action}` : action;
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: name, id: order.id }),
    });
    const body = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(body.error ?? "Could not update the order.");
      return;
    }
    onDone();
  }

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={() => void act("confirm")} className="h-11 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff] disabled:opacity-60">
        Confirm delivery
      </button>
      <button type="button" disabled={busy} onClick={() => void act("dispute")} className="h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-white disabled:opacity-60">
        Open a dispute
      </button>
      {error ? <p className="basis-full text-sm text-amber-300">{error}</p> : null}
    </div>
  );
}
