"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AccountMenu } from "@/components/account-menu";
import { useAuth } from "@/lib/auth";

export function AccountShell({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready || user) return;
    const next = `${window.location.pathname}${window.location.search}`;
    const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/account/orders";
    router.replace(`/sign-in?next=${encodeURIComponent(safe)}`);
  }, [ready, user, router]);

  if (!ready || !user) {
    return <p className="px-4 py-16 text-sm text-muted-foreground">Checking sign-in…</p>;
  }

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 md:grid-cols-[260px_1fr]">
      <aside className="hidden md:block">
        <AccountMenu />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
