"use client";

import Link from "next/link";
import { useState } from "react";

import { useAuth } from "@/lib/auth";

export default function CoachApplyPage() {
  const { user, ready } = useAuth();
  const [name, setName] = useState("");
  const [discord, setDiscord] = useState("");
  const [games, setGames] = useState("");
  const [experience, setExperience] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setError("");
    const response = await fetch("/api/coaching", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": user.email },
      body: JSON.stringify({ action: "apply", name, discord, games, experience }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error ?? "Could not send the application.");
      return;
    }
    setMessage("Application sent. It stays pending until the Boostersforyou team approves it.");
  }

  return (
    <article className="mx-auto w-full max-w-xl px-4 pt-8 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Coaching</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Apply to coach</h1>
      <p className="mt-3 text-sm text-[#c5ced6]">Applications start as pending. You can list sessions only after approval. The same admin review used for currency sellers approves coaches.</p>
      {!ready ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {ready && !user ? <p className="mt-6 text-sm text-[#c5ced6]"><Link href="/sign-in" className="font-bold text-[#22d3ee]">Sign in</Link> before you apply.</p> : null}
      {user ? (
        <form onSubmit={submit} className="mt-6 rounded-2xl border border-white/10 bg-[#171a21] p-4">
          <label className="block text-sm font-semibold text-[#c5ced6]">Name<input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required /></label>
          <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">Discord<input value={discord} onChange={(event) => setDiscord(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required /></label>
          <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">Games<textarea value={games} onChange={(event) => setGames(event.target.value)} className="mt-1 min-h-24 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 py-2 text-white" required /></label>
          <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">Coaching experience<textarea value={experience} onChange={(event) => setExperience(event.target.value)} className="mt-1 min-h-24 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 py-2 text-white" required /></label>
          {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
          {message ? <p className="mt-3 text-sm text-[#22d3ee]">{message}</p> : null}
          <button type="submit" className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] font-bold text-[#041316]">Submit for review</button>
        </form>
      ) : null}
    </article>
  );
}
