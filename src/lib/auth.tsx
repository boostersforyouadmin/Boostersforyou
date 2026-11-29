"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

/**
 * Demo session stored only in this browser.
 *
 * Swap this provider for Auth.js (NextAuth) with Google and Discord, or for
 * Supabase Auth, and keep the same useAuth() shape:
 * user, ready, signInWithPassword, signInWithProvider, signUp, signOut.
 * Passwords are not stored.
 */
export type AuthProviderName = "password" | "google" | "discord";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  provider: AuthProviderName;
  example: true;
};

type AuthValue = {
  user: AuthUser | null;
  ready: boolean;
  signInWithPassword: (email: string, password: string) => void;
  signInWithProvider: (provider: "google" | "discord") => void;
  signUp: (input: { name: string; email: string; password: string }) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);
const storageKey = "bfy-session";

const providerUsers: Record<"google" | "discord", Omit<AuthUser, "id">> = {
  google: {
    email: "alex.p@example.com",
    name: "Alex P.",
    provider: "google",
    example: true,
  },
  discord: {
    email: "jordan.m@example.com",
    name: "Jordan M.",
    provider: "discord",
    example: true,
  },
};

function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "Player";
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length === 0) return "Player";
  const first = parts[0].slice(0, 1).toUpperCase() + parts[0].slice(1);
  const second = parts[1]?.slice(0, 1).toUpperCase();
  return second ? `${first} ${second}.` : first;
}

function readSession(): AuthUser | null {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return null;
    const user = JSON.parse(saved) as AuthUser;
    if (!user?.email || !user?.name) return null;
    return { ...user, example: true };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setUser(readSession());
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (user) localStorage.setItem(storageKey, JSON.stringify(user));
    else localStorage.removeItem(storageKey);
  }, [user, ready]);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      ready,
      signInWithPassword: (email, password) => {
        const trimmed = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || password.length === 0) {
          throw new Error("Enter an email and a password. Any password works on this demo.");
        }
        setUser({
          id: crypto.randomUUID(),
          email: trimmed,
          name: nameFromEmail(trimmed),
          provider: "password",
          example: true,
        });
      },
      signInWithProvider: (provider) => {
        setUser({ id: crypto.randomUUID(), ...providerUsers[provider] });
      },
      signUp: ({ name, email, password }) => {
        const trimmed = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || password.length === 0) {
          throw new Error("Enter an email and a password. Any password works on this demo.");
        }
        setUser({
          id: crypto.randomUUID(),
          email: trimmed,
          name: name.trim() || nameFromEmail(trimmed),
          provider: "password",
          example: true,
        });
      },
      signOut: () => setUser(null),
    }),
    [user, ready],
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
