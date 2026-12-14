"use client";

import { useEffect } from "react";

import { useAuth } from "@/lib/auth";
import { PRESENCE } from "@/lib/marketplace-config";

/** Pings presence while a signed-in seller's tab is visible. The server ignores everyone else. */
export function SellerHeartbeat() {
  const { user, ready } = useAuth();

  useEffect(() => {
    if (!ready || !user?.email) return;
    const beat = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/presence", { method: "POST", headers: { "x-bfy-email": user.email } });
    };
    beat();
    const timer = window.setInterval(beat, PRESENCE.heartbeatMs);
    document.addEventListener("visibilitychange", beat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [ready, user]);

  return null;
}
