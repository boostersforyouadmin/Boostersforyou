"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";

let currentUnread = 0;
const listeners = new Set<(count: number) => void>();

function publishUnread(count: number) {
  currentUnread = count;
  listeners.forEach((listener) => listener(count));
}

export function noteThreadRead(threadUnread: number) {
  if (threadUnread > 0) publishUnread(Math.max(0, currentUnread - threadUnread));
}

export function refreshUnread() {
  void fetch("/api/messages?view=unread")
    .then((response) => (response.ok ? response.json() : null))
    .then((body: { unread?: number } | null) => {
      if (body) publishUnread(body.unread ?? 0);
    })
    .catch(() => undefined);
}

export function useUnreadCount() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(currentUnread);

  useEffect(() => {
    listeners.add(setUnread);
    setUnread(currentUnread);
    return () => {
      listeners.delete(setUnread);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      publishUnread(0);
      return;
    }
    refreshUnread();
    const timer = window.setInterval(refreshUnread, 15000);
    return () => window.clearInterval(timer);
  }, [user]);

  return unread;
}

export function UnreadBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="grid min-w-5 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-1.5 text-[0.65rem] font-bold text-[#ffffff]">
      {count > 99 ? "99+" : count}
    </span>
  );
}
