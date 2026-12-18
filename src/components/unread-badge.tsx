"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

export function useUnreadCount() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    let cancelled = false;
    async function load() {
      const response = await fetch("/api/messages?view=unread");
      if (!response.ok) return;
      const body = (await response.json()) as { unread?: number };
      if (!cancelled) setUnread(body.unread ?? 0);
    }
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [user]);

  return unread;
}

export function UnreadBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="grid min-w-5 place-items-center rounded-full bg-[#22d3ee] px-1.5 text-[0.65rem] font-bold text-[#041316]">
      {count > 99 ? "99+" : count}
    </span>
  );
}
