"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

type Application = {
  id: string;
  name: string;
  email: string;
  discord: string;
  games: string;
  experience: string;
  desk?: "currency" | "coaching";
  status: "pending" | "approved" | "rejected";
};

export default function AdminSellersPage() {
  const { user, ready } = useAuth();
  const [applications, setApplications] = useState<Application[] | null>(null);
  const [error, setError] = useState("");

  async function load(email: string) {
    const response = await fetch("/api/marketplace?view=admin", { headers: { "x-bfy-email": email } });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Admin only.");
      setApplications([]);
      return;
    }
    setError("");
    setApplications(body.applications ?? []);
  }

  useEffect(() => {
    if (user) void load(user.email);
  }, [user]);

  async function review(id: string, status: "approved" | "rejected") {
    if (!user) return;
    await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "review", id, status }),
    });
    await load(user.email);
  }

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Admin</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Seller approvals</h1>
      {!ready || (user && applications === null) ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {ready && !user ? <p className="mt-6 text-sm text-[#c5ced6]">Sign in with the owner email to review sellers.</p> : null}
      {error ? <p className="mt-6 text-sm text-amber-300">{error}</p> : null}
      <div className="mt-6 space-y-3">
        {(applications ?? []).map((application) => (
          <article key={application.id} className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{application.name}</h2>
                <p className="text-sm text-[#8b98a5]">Discord · {application.discord} · {application.email}</p>
              </div>
              <span className="rounded-full bg-amber-300/15 px-2 py-1 text-xs font-bold text-amber-300">{application.status}</span>
            </div>
            <p className="mt-3 text-sm text-[#c5ced6]"><strong className="text-white">Desk.</strong> {application.desk ?? "currency"}</p>
            <p className="mt-3 text-sm text-[#c5ced6]"><strong className="text-white">Games and servers.</strong> {application.games}</p>
            <p className="mt-2 text-sm text-[#c5ced6]"><strong className="text-white">Experience.</strong> {application.experience}</p>
            {application.status === "pending" ? (
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => review(application.id, "approved")} className="h-10 cursor-pointer rounded-lg bg-[#22d3ee] px-3 text-sm font-bold text-[#041316]">Approve</button>
                <button type="button" onClick={() => review(application.id, "rejected")} className="h-10 cursor-pointer rounded-lg border border-rose-300/50 px-3 text-sm font-bold text-rose-200">Reject</button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </article>
  );
}
