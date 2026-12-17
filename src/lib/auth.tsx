"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AuthProviderName = "password" | "google" | "discord";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  provider: AuthProviderName;
  seller: boolean;
};

type Providers = { google: boolean; discord: boolean };

type AuthValue = {
  user: AuthUser | null;
  ready: boolean;
  providers: Providers;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<AuthUser | null>;
};

const AuthContext = createContext<AuthValue | null>(null);

async function readError(response: Response) {
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  throw new Error(body.error || "Could not sign in.");
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [providers, setProviders] = useState<Providers>({ google: false, discord: false });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/session")
      .then((response) => response.json())
      .then((body) => {
        if (cancelled) return;
        setUser(body.user ?? null);
        setProviders(body.providers ?? { google: false, discord: false });
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      ready,
      providers,
      signInWithPassword: async (email, password) => {
        const response = await fetch("/api/auth/sign-in", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!response.ok) await readError(response);
        const body = (await response.json()) as { user: AuthUser };
        setUser(body.user);
      },
      signUp: async ({ name, email, password }) => {
        const response = await fetch("/api/auth/sign-up", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        if (!response.ok) await readError(response);
        const body = (await response.json()) as { user: AuthUser };
        setUser(body.user);
      },
      signOut: async () => {
        await fetch("/api/auth/sign-out", { method: "POST" });
        setUser(null);
      },
      refresh: async () => {
        const response = await fetch("/api/auth/session");
        const body = (await response.json()) as { user?: AuthUser | null };
        const next = body.user ?? null;
        setUser(next);
        return next;
      },
    }),
    [user, ready, providers],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

export function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "BF";
}
