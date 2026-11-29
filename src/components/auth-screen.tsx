"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth, type AuthProviderName } from "@/lib/auth";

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
  const [error, setError] = useState("");

  function finish() {
    const next = new URLSearchParams(window.location.search).get("next");
    const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account/orders";
    router.push(safe);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      if (mode === "sign-up") auth.signUp({ name, email, password });
      else auth.signInWithPassword(email, password);
      finish();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in.");
    }
  }

  function provider(next: Extract<AuthProviderName, "google" | "discord">) {
    auth.signInWithProvider(next);
    finish();
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-10">
      <h1 className="text-center text-3xl font-extrabold tracking-tight text-white">
        {mode === "sign-in" ? "Sign in" : "Create an account"}
      </h1>
      <p className="mt-2 text-center text-sm text-[#c5ced6]">
        {mode === "sign-in" ? "Track your orders and chat with your booster." : "Demo account on this device only."}
      </p>
      <p className="mt-3 text-center text-xs text-[#8b98a5]">Demo sign-in. Any email and password works. Nothing is sent to a server.</p>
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
              placeholder="Alex P."
              className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-[#171a21] px-3"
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
          className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-[#171a21] px-3"
        />
        <div className="mt-4 flex items-center justify-between">
          <label className="text-sm font-medium" htmlFor="password">
            Password
          </label>
          {mode === "sign-in" ? (
            <Link href="/forgot-password" className="text-sm font-semibold text-[#22d3ee]">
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
          className="mt-1 h-12 w-full rounded-xl border border-white/10 bg-[#171a21] px-3"
        />
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        <button type="submit" className="mt-5 h-12 w-full rounded-xl bg-[#22d3ee] text-sm font-bold text-[#041316]">
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-[#8b98a5]">
        <span className="h-px flex-1 bg-white/10" />
        or
        <span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => provider("google")}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#171a21] text-sm font-semibold"
        >
          <GoogleMark /> Continue with Google
        </button>
        <button
          type="button"
          onClick={() => provider("discord")}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#171a21] text-sm font-semibold"
        >
          <DiscordMark /> Continue with Discord
        </button>
      </div>
      <p className="mt-6 text-center text-sm text-[#c5ced6]">
        {mode === "sign-in" ? (
          <>
            New here?{" "}
            <Link href="/sign-up" className="font-semibold text-[#22d3ee]">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/sign-in" className="font-semibold text-[#22d3ee]">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
