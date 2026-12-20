"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import type { Enquiry } from "@/lib/enquiries";

export default function EnquiriesPage() {
  const { user, ready } = useAuth();
  const [rows, setRows] = useState<Enquiry[] | null>(null);
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch("/api/enquiries");
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Admin only.");
      setRows([]);
      return;
    }
    setError("");
    setRows(body.enquiries ?? []);
  }

  useEffect(() => {
    if (user) void load();
  }, [user]);

  async function setStatus(id: string, status: Enquiry["status"]) {
    await fetch("/api/enquiries", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  }

  return (
    <article className="mx-auto w-full max-w-4xl px-4 py-8 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#c4b5fd] uppercase">Admin</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Quote requests</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">
        <Link href="/admin/sellers" className="font-bold text-[#c4b5fd]">Seller applications</Link>
      </p>
      {!ready || (user && rows === null) ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {ready && !user ? <p className="mt-6 text-sm text-[#c5ced6]">Sign in with an admin email.</p> : null}
      {error ? <p className="mt-6 text-sm text-amber-300">{error}</p> : null}
      <div className="mt-6 space-y-3">
        {(rows ?? []).map((row) => (
          <article key={row.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-white">{row.name}</h2>
                <p className="text-sm text-[#8b98a5]">{row.email}{row.discord ? ` · ${row.discord}` : ""}</p>
              </div>
              <span className="rounded-full bg-amber-300/15 px-2 py-1 text-xs font-bold text-amber-300">{row.status}</span>
            </div>
            <p className="mt-3 text-sm text-white">{row.game} · {row.service}</p>
            <p className="mt-1 text-sm text-[#c5ced6]">{row.currentRank} → {row.goal}</p>
            <p className="mt-1 text-sm text-[#c5ced6]">{row.server} · {row.mode}</p>
            {row.notes ? <p className="mt-2 text-sm text-[#c5ced6]">{row.notes}</p> : null}
            <p className="mt-2 text-xs text-[#8b98a5]">{row.createdAt}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void setStatus(row.id, "read")} className="h-9 cursor-pointer rounded-lg border border-white/15 px-3 text-sm font-bold text-white">Mark read</button>
              <button type="button" onClick={() => void setStatus(row.id, "closed")} className="h-9 cursor-pointer rounded-lg border border-white/15 px-3 text-sm font-bold text-white">Close</button>
            </div>
          </article>
        ))}
        {rows && rows.length === 0 && !error ? <p className="text-sm text-[#c5ced6]">No quote requests yet.</p> : null}
      </div>
    </article>
  );
}
