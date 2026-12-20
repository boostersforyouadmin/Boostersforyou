"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

type Application = {
  id: string;
  name: string;
  email: string;
  discord: string;
  games: string;
  experience: string;
  desk?: "currency" | "coaching" | "boosting" | "accounts";
  status: "pending" | "approved" | "rejected";
};

type StaffApplication = {
  id: string;
  email: string;
  discord: string;
  country: string;
  roles: string[];
  games: string[];
  rankProof: string;
  region: string;
  availability: string;
  signedName: string;
  signedAt: string;
  signedIp: string;
  agreementVersion: string;
  status: "pending" | "approved" | "rejected";
};

export default function AdminSellersPage() {
  const { user, ready } = useAuth();
  const [applications, setApplications] = useState<Application[] | null>(null);
  const [staff, setStaff] = useState<StaffApplication[] | null>(null);
  const [error, setError] = useState("");
  const [refundId, setRefundId] = useState("");
  const [refundNote, setRefundNote] = useState("");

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
    const staffResponse = await fetch("/api/apply?view=admin", { headers: { "x-bfy-email": email } });
    const staffBody = await staffResponse.json();
    setStaff(staffResponse.ok ? staffBody.applications ?? [] : []);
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

  async function refund() {
    if (!user) return;
    setRefundNote("");
    const response = await fetch("/api/stripe/refund", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ id: refundId.trim() }),
    });
    const body = await response.json();
    setRefundNote(response.ok ? "Refund sent." : body.error ?? "Could not refund that order.");
  }

  async function reviewStaff(id: string, status: "approved" | "rejected") {
    if (!user) return;
    await fetch("/api/apply", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "review", id, status }),
    });
    await load(user.email);
  }

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#c4b5fd] uppercase">Admin</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Applications</h1>
      <p className="mt-2 text-sm"><Link href="/admin/enquiries" className="font-bold text-[#c4b5fd]">Quote requests</Link></p>
      <h2 className="mt-8 text-xl font-extrabold text-white">Staff applications</h2>
      {!ready || (user && applications === null) ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {ready && !user ? <p className="mt-6 text-sm text-[#c5ced6]">Sign in with an admin email to review applications.</p> : null}
      {error ? <p className="mt-6 text-sm text-amber-300">{error}</p> : null}
      <div className="mt-3 space-y-3">
        {(staff ?? []).map((application) => (
          <article key={application.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold">{application.signedName}</h3>
                <p className="text-sm text-[#8b98a5]">{application.roles.join(", ")} · {application.discord} · {application.email}</p>
              </div>
              <span className="rounded-full bg-amber-300/15 px-2 py-1 text-xs font-bold text-amber-300">{application.status}</span>
            </div>
            <p className="mt-3 text-sm text-[#c5ced6]"><strong className="text-white">Games.</strong> {application.games.join(", ")}</p>
            <p className="mt-2 text-sm text-[#c5ced6]"><strong className="text-white">Rank.</strong> {application.rankProof}</p>
            <p className="mt-2 text-sm text-[#c5ced6]"><strong className="text-white">Region.</strong> {application.region} · {application.availability} h/week · {application.country}</p>
            <p className="mt-2 text-sm text-[#8b98a5]">Signed {application.signedAt} · {application.agreementVersion} · {application.signedIp}</p>
            {application.status === "pending" ? (
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => reviewStaff(application.id, "approved")} className="h-10 cursor-pointer rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff]">Approve</button>
                <button type="button" onClick={() => reviewStaff(application.id, "rejected")} className="h-10 cursor-pointer rounded-lg border border-rose-300/50 px-3 text-sm font-bold text-rose-200">Reject</button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      <h2 className="mt-8 text-xl font-extrabold text-white">Refund an order</h2>
      <p className="mt-2 text-sm text-[#c5ced6]">Refunds work only before the seller has been paid. Enter the order id.</p>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void refund();
        }}
      >
        <input value={refundId} onChange={(event) => setRefundId(event.target.value)} placeholder="Order id" className="h-10 min-w-48 flex-1 rounded-lg border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm text-white" />
        <button type="submit" className="h-10 cursor-pointer rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff]">Refund</button>
      </form>
      {refundNote ? <p className="mt-2 text-sm text-[#c5ced6]">{refundNote}</p> : null}
      <h2 className="mt-8 text-xl font-extrabold text-white">Marketplace applications</h2>
      <div className="mt-3 space-y-3">
        {(applications ?? []).map((application) => (
          <article key={application.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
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
                <button type="button" onClick={() => review(application.id, "approved")} className="h-10 cursor-pointer rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff]">Approve</button>
                <button type="button" onClick={() => review(application.id, "rejected")} className="h-10 cursor-pointer rounded-lg border border-rose-300/50 px-3 text-sm font-bold text-rose-200">Reject</button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </article>
  );
}
