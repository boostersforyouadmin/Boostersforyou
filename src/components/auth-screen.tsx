"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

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
      <path
        fill="#5865F2"
        d="M19.3 5.2A17 17 0 0 0 15 4l-.4.8a15 15 0 0 1 3.7 1.4 16 16 0 0 0-12.6 0A12 12 0 0 1 9.4 4.8L9 4a17 17 0 0 0-4.3 1.2C2.2 8.7 1.5 12.1 1.7 15.5A17.4 17.4 0 0 0 7 18l.8-1.1a11 11 0 0 1-1.7-.8l.4-.3c3.3 1.5 6.9 1.5 10.2 0l.4.3c-.5.3-1.1.6-1.7.8l.8 1.1a17.4 17.4 0 0 0 5.3-2.5c.4-3.9-.6-7.3-2.2-10.3ZM8.8 14.1c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2-.8 2-1.8 2Zm6.4 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2-.8 2-1.8 2Z"
      />
    </svg>
  );
}

export function AuthScreen({ mode }: { mode: "sign-in" | "sign-up" }) {
  const auth = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [next, setNext] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("role") === "seller") setRole("seller");
    const requested = params.get("next") ?? params.get("returnUrl");
    setNext(requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : null);
  }, []);

  function nextPath() {
    return next;
  }

  function withNext(path: string) {
    return next ? `${path}?next=${encodeURIComponent(next)}` : path;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (mode === "sign-up" && role === "seller" && !agreed) {
      setError("Agree to the seller agreement first.");
      return;
    }
    setSending(true);
    try {
      if (mode === "sign-up") {
        await auth.signUp({ name, email, password });
        if (role === "seller") {
          const response = await fetch("/api/marketplace", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: "register-seller", name, agreed: true }),
          });
          const body = await response.json();
          if (!response.ok) throw new Error(body.error ?? "Could not open the seller desk.");
          await auth.refresh();
          router.push("/seller");
          return;
        }
      } else {
        await auth.signInWithPassword(email, password);
      }
      router.push(nextPath() ?? "/account/orders");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-10">
      <h1 className="text-center text-3xl font-extrabold tracking-tight text-white">
        {mode === "sign-in" ? "Sign in" : role === "seller" ? "Create a Seller account" : "Create a Buyer account"}
      </h1>
      <p className="mt-2 text-center text-sm text-[#c5ced6]">
        {mode === "sign-in" ? "Track your orders and message sellers." : "Buy boosts, accounts, currency, and coaching. A seller account can sell as well."}
      </p>
      {mode === "sign-up" ? (
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setRole("buyer")} className={`rounded-xl px-3 py-3 text-left text-sm ${role === "buyer" ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "bg-[rgba(255,255,255,0.045)] text-white"}`}>
            <span className="block font-bold">Buyer account</span>
            <span className="mt-1 block text-xs leading-4">Buy boosts, accounts, currency, and coaching.</span>
          </button>
          <button type="button" onClick={() => setRole("seller")} className={`rounded-xl px-3 py-3 text-left text-sm ${role === "seller" ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "bg-[rgba(255,255,255,0.045)] text-white"}`}>
            <span className="block font-bold">Seller account</span>
            <span className="mt-1 block text-xs leading-4">Sell on Boostersforyou and buy too.</span>
          </button>
        </div>
      ) : null}
      <form onSubmit={submit} className="mt-6" noValidate>
        {mode === "sign-up" ? (
          <>
            <label className="block text-sm font-medium" htmlFor="name">
              Name
            </label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3"
            />
          </>
        ) : null}
        <label className={`block text-sm font-medium ${mode === "sign-up" ? "mt-4" : ""}`} htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@email.com"
          className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3"
        />
        <div className="mt-4 flex items-center justify-between">
          <label className="text-sm font-medium" htmlFor="password">
            Password
          </label>
          {mode === "sign-in" ? (
            <Link href="/forgot-password" className="text-sm font-semibold text-[#c4b5fd]">
              Forgot password?
            </Link>
          ) : null}
        </div>
        <input
          id="password"
          type="password"
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3"
        />
        {mode === "sign-up" && role === "seller" ? (
          <label className="mt-4 flex items-start gap-2 text-sm text-[#c5ced6]">
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-1" />
            <span>I agree to the <Link href="/agreement" className="font-bold text-[#c4b5fd]">Seller Agreement</Link>.</span>
          </label>
        ) : null}
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        <button type="submit" disabled={sending} className="mt-5 h-12 w-full rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-[#ffffff]">
          {mode === "sign-in" ? "Sign in" : role === "seller" ? "Create Seller Account" : "Create account"}
        </button>
      </form>
      {auth.providers?.google || auth.providers?.discord ? (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-[#8b98a5]">
            <span className="h-px flex-1 bg-white/10" />
            or
            <span className="h-px flex-1 bg-white/10" />
          </div>
          <div className="space-y-3">
            {auth.providers?.google ? (
              <a href={withNext("/api/auth/google")} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[rgba(255,255,255,0.045)] text-sm font-semibold">
                <GoogleMark /> Continue with Google
              </a>
            ) : null}
            {auth.providers?.discord ? (
              <a href={withNext("/api/auth/discord")} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[rgba(255,255,255,0.045)] text-sm font-semibold">
                <DiscordMark /> Continue with Discord
              </a>
            ) : null}
          </div>
        </>
      ) : null}
      <p className="mt-6 text-center text-sm text-[#c5ced6]">
        {mode === "sign-in" ? (
          <>
            New here?{" "}
            <Link href={withNext("/sign-up")} className="font-semibold text-[#c4b5fd]">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={withNext("/sign-in")} className="font-semibold text-[#c4b5fd]">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
