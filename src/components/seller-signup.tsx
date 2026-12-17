"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/lib/auth";

const dialCodes = ["+1", "+7", "+20", "+27", "+30", "+31", "+32", "+33", "+34", "+36", "+39", "+41", "+43", "+44", "+45", "+46", "+47", "+48", "+49", "+51", "+52", "+55", "+60", "+61", "+62", "+63", "+64", "+65", "+66", "+81", "+82", "+84", "+86", "+90", "+91", "+92", "+94", "+95", "+98", "+212", "+213", "+216", "+234", "+254", "+351", "+352", "+353", "+354", "+358", "+370", "+371", "+372", "+380", "+420", "+421", "+852", "+853", "+855", "+856", "+880", "+886", "+960", "+961", "+962", "+966", "+971", "+972", "+974", "+975", "+977"];

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.6 3.1 14.5 2.2 12 2.2 6.9 2.2 2.8 6.3 2.8 11.4S6.9 20.6 12 20.6c5.4 0 9-3.8 9-9.1 0-.6 0-1.1-.1-1.5H12Z" />
    </svg>
  );
}

function DiscordMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#5865F2" d="M19.3 5.2A17 17 0 0 0 15 4l-.4.8a15 15 0 0 1 3.7 1.4 16 16 0 0 0-12.6 0A12 12 0 0 1 9.4 4.8L9 4a17 17 0 0 0-4.3 1.2C2.2 8.7 1.5 12.1 1.7 15.5A17.4 17.4 0 0 0 7 18l.8-1.1a11 11 0 0 1-1.7-.8l.4-.3c3.3 1.5 6.9 1.5 10.2 0l.4.3c-.5.3-1.1.6-1.7.8l.8 1.1a17.4 17.4 0 0 0 5.3-2.5c.4-3.9-.6-7.3-2.2-10.3Z" />
    </svg>
  );
}

export function SellerSignup() {
  const auth = useAuth();
  const router = useRouter();
  const [channel, setChannel] = useState<"email" | "phone">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dialCode, setDialCode] = useState("");
  const [phone, setPhone] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function grant(sellerName: string, sellerEmail: string) {
    const response = await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": sellerEmail },
      body: JSON.stringify({ action: "register-seller", name: sellerName, agreed: true }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Could not open the seller desk.");
  }

  async function submitEmail(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!agreed) {
      setError("Agree to the seller agreement first.");
      return;
    }
    setSending(true);
    try {
      await auth.signUp({ name, email, password });
      await grant(name, email.trim().toLowerCase());
      router.push("/seller");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create the account.");
    } finally {
      setSending(false);
    }
  }

  function unavailable(kind: "google" | "discord" | "phone") {
    setError(
      kind === "phone"
        ? "Text verification is not connected. It needs an SMS provider and a from-number. No code was sent."
        : kind === "google"
          ? "Google sign-in is not connected. It needs a Google OAuth client on this site. No login was started."
          : "Discord sign-in is not connected. It needs a Discord OAuth app on this site. No login was started.",
    );
  }

  return (
    <div
      className="min-h-[70vh] px-4 py-10"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
        backgroundSize: "42px 42px",
      }}
    >
      <form onSubmit={channel === "email" ? submitEmail : (event) => { event.preventDefault(); unavailable("phone"); }} className="mx-auto w-full max-w-md rounded-3xl border border-white/10 bg-[#171a21] px-6 py-8 shadow-2xl">
        <p className="text-center text-xs font-bold tracking-[0.18em] text-[#22d3ee]">SELLER</p>
        <h1 className="mt-2 text-center text-3xl font-extrabold text-white">Create a seller account</h1>
        <p className="mt-2 text-center text-sm leading-6 text-[#c5ced6]">Sign up and start selling. No application, and no waiting for approval.</p>
        {auth.providers?.google ? (
          <a href="/api/auth/google" className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#12151b] text-sm font-semibold text-white">
            <GoogleMark /> Continue with Google
          </a>
        ) : null}
        {auth.providers?.discord ? (
          <a href="/api/auth/discord" className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#12151b] text-sm font-semibold text-white ${auth.providers?.google ? "mt-3" : "mt-6"}`}>
            <DiscordMark /> Continue with Discord
          </a>
        ) : null}
        {auth.providers?.google || auth.providers?.discord ? <p className="my-4 text-center text-xs text-[#8b98a5]">or sign up with</p> : <div className="mt-6" />}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { setChannel("email"); setError(""); }} className={`h-11 rounded-xl text-sm font-bold ${channel === "email" ? "bg-[#22d3ee] text-[#041316]" : "bg-[#12151b] text-white"}`}>Email</button>
          <button type="button" onClick={() => { setChannel("phone"); setError(""); }} className={`h-11 rounded-xl text-sm font-bold ${channel === "phone" ? "bg-[#22d3ee] text-[#041316]" : "bg-[#12151b] text-white"}`}>Phone number</button>
        </div>
        {channel === "email" ? (
          <div className="mt-4 space-y-3">
            <label className="block text-sm text-[#c5ced6]">Name
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="block text-sm text-[#c5ced6]">Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@email.com" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="block text-sm text-[#c5ced6]">Password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-[9rem_1fr] gap-2">
              <label className="block text-sm text-[#c5ced6]">Dial code
                <select value={dialCode} onChange={(event) => setDialCode(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-2 text-white">
                  <option value="">Dial code</option>
                  {dialCodes.map((code) => <option key={code} value={code}>{code}</option>)}
                </select>
              </label>
              <label className="block text-sm text-[#c5ced6]">Phone number
                <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="Phone number" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
              </label>
            </div>
            <p className="text-xs text-[#8b98a5]">Phone sign-up is not available. Use email.</p>
          </div>
        )}
        <label className="mt-4 flex items-start gap-2 text-sm text-[#c5ced6]">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-1" />
          <span>I agree to the <Link href="/agreement" className="font-bold text-[#22d3ee]">Independent Contractor & Seller Agreement</Link>.</span>
        </label>
        {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
        <button type="submit" disabled={sending} className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-[#22d3ee] text-sm font-bold text-[#041316] disabled:opacity-60">
          {channel === "email" ? (sending ? "Creating…" : "Create seller account") : "Send code"}
        </button>
        <p className="mt-4 text-center text-sm text-[#8b98a5]">Already have an account? <Link href="/sign-in?next=/seller" className="font-bold text-[#22d3ee]">Sign in</Link></p>
      </form>
    </div>
  );
}
