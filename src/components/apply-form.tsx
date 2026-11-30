"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { AgreementDocument } from "@/components/agreement-document";
import { PayoutModels } from "@/components/payout-panel";
import { games } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";

const roleOptions = [
  { id: "booster", label: "Booster" },
  { id: "coach", label: "Coach" },
  { id: "accounts", label: "Account seller" },
  { id: "currency", label: "Currency seller" },
] as const;

export function ApplyForm() {
  const initialRole = useSearchParams().get("role") ?? "";
  const { user } = useAuth();
  const [roles, setRoles] = useState<string[]>(roleOptions.some((role) => role.id === initialRole) ? [initialRole] : []);
  const [pickedGames, setPickedGames] = useState<string[]>([]);
  const [gameQuery, setGameQuery] = useState("");
  const [rankProof, setRankProof] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");
  const [region, setRegion] = useState("");
  const [discord, setDiscord] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [country, setCountry] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [availability, setAvailability] = useState("");
  const [otherSites, setOtherSites] = useState("");
  const [why, setWhy] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [signedName, setSignedName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user?.email) setEmail((current) => current || user.email);
  }, [user]);

  const visibleGames = useMemo(() => {
    const needle = gameQuery.trim().toLowerCase();
    return games.filter((game) => needle.length === 0 || game.name.toLowerCase().includes(needle)).slice(0, 40);
  }, [gameQuery]);

  function toggle(list: string[], value: string, setList: (next: string[]) => void) {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    setMessage("");
    const response = await fetch("/api/apply", {
      method: "POST",
      headers: { "content-type": "application/json", ...(user ? { "x-bfy-email": user.email } : {}) },
      body: JSON.stringify({
        email: email || user?.email || "",
        discord,
        country,
        ageConfirmed,
        roles,
        games: pickedGames,
        rankProof,
        screenshotUrl,
        region,
        availability,
        otherSites,
        why,
        agreed,
        signedName,
      }),
    });
    const body = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(body.error ?? "Could not send the application.");
      return;
    }
    setMessage("Application sent. It stays pending until it is approved.");
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-6">
      <PayoutModels />
      <fieldset>
        <legend className="text-sm font-bold text-white">Role</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {roleOptions.map((role) => (
            <label key={role.id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#171a21] px-3 py-3 text-sm text-white">
              <input type="checkbox" checked={roles.includes(role.id)} onChange={() => toggle(roles, role.id, setRoles)} />
              {role.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-bold text-white">Games</legend>
        <input value={gameQuery} onChange={(event) => setGameQuery(event.target.value)} placeholder="Search games" className="mt-2 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" />
        <div className="mt-2 grid max-h-48 gap-1 overflow-y-auto rounded-xl border border-white/10 bg-[#171a21] p-2">
          {visibleGames.map((game) => (
            <label key={game.slug} className="flex items-center gap-2 px-2 py-1 text-sm text-[#c5ced6]">
              <input type="checkbox" checked={pickedGames.includes(game.slug)} onChange={() => toggle(pickedGames, game.slug, setPickedGames)} />
              {game.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-semibold text-[#c5ced6]">Current or peak rank, or other proof
        <textarea value={rankProof} onChange={(event) => setRankProof(event.target.value)} className="mt-1 min-h-24 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 py-2 text-white" required />
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Screenshot link, optional
        <input value={screenshotUrl} onChange={(event) => setScreenshotUrl(event.target.value)} placeholder="https://" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" />
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Region / server
        <input value={region} onChange={(event) => setRegion(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required />
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Discord username
        <input value={discord} onChange={(event) => setDiscord(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required />
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Email
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required />
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Country
        <input value={country} onChange={(event) => setCountry(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required />
      </label>
      <label className="flex items-center gap-2 text-sm text-white">
        <input type="checkbox" checked={ageConfirmed} onChange={(event) => setAgeConfirmed(event.target.checked)} />
        I confirm I am 18 or older
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Availability, hours per week
        <input value={availability} onChange={(event) => setAvailability(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required />
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Experience on other sites, optional links
        <textarea value={otherSites} onChange={(event) => setOtherSites(event.target.value)} className="mt-1 min-h-20 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 py-2 text-white" />
      </label>
      <label className="block text-sm font-semibold text-[#c5ced6]">Why do you want to join?
        <textarea value={why} onChange={(event) => setWhy(event.target.value)} className="mt-1 min-h-24 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 py-2 text-white" required />
      </label>
      <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-extrabold text-white">Agreement</h2>
          <Link href="/agreement" className="text-sm font-bold text-[#22d3ee]">Open printable page</Link>
        </div>
        <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-white/10 bg-[#0f1115] p-4">
          <AgreementDocument />
        </div>
        <label className="mt-3 flex items-start gap-2 text-sm text-white">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-1" />
          I have read the Independent Contractor & Seller Agreement and I agree to it.
        </label>
        <label className="mt-3 block text-sm font-semibold text-[#c5ced6]">Type your full legal name to sign
          <input value={signedName} onChange={(event) => setSignedName(event.target.value)} autoComplete="name" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#0f1115] px-3 text-white" required />
        </label>
      </section>
      {error ? <p className="text-sm text-amber-300">{error}</p> : null}
      {message ? <p className="text-sm text-[#22d3ee]">{message}</p> : null}
      <button type="submit" disabled={sending} className="h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] font-bold text-[#041316] disabled:opacity-60">
        {sending ? "Sending…" : "Submit application"}
      </button>
    </form>
  );
}
