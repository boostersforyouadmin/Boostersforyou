"use client";

import Link from "next/link";
import { Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { refreshUnread } from "@/components/unread-badge";
import { useAuth } from "@/lib/auth";

type ChatMessage = {
  id: string;
  mine: boolean;
  body: string;
  createdAt: string;
};

type ThreadDetail = {
  id: string;
  counterpart: string;
  counterpartInitials?: string;
  presence?: "online" | "away" | "offline";
  messages: ChatMessage[];
};

function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function SellerChat({
  sellerId,
  sellerName,
  sellerInitials,
  presence,
  owner,
}: {
  sellerId: string;
  sellerName: string;
  sellerInitials: string;
  presence: "online" | "away" | "offline";
  owner: boolean;
}) {
  const { user, ready } = useAuth();
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const canChat = Boolean(ready && user && !owner);
  const loading = canChat && !thread && !error;
  const scroller = useRef<HTMLDivElement>(null);
  const signInHref = `/sign-in?next=${encodeURIComponent(`/sellers/${sellerId}#watch`)}`;
  const online = (thread?.presence ?? presence) === "online";
  const away = (thread?.presence ?? presence) === "away";

  useEffect(() => {
    if (!canChat) return;
    let cancelled = false;
    void fetch("/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "open", sellerId }),
    })
      .then(async (response) => {
        const body = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setError(body.error ?? "Could not open that conversation.");
          setThread(null);
          return;
        }
        setThread(body.thread);
        refreshUnread();
      })
      .catch(() => {
        if (!cancelled) setError("Could not open that conversation.");
      });
    return () => {
      cancelled = true;
    };
  }, [canChat, sellerId]);

  useEffect(() => {
    if (!thread?.id) return;
    const id = thread.id;
    const timer = window.setInterval(() => {
      void fetch(`/api/messages?thread=${encodeURIComponent(id)}`)
        .then(async (response) => {
          const body = await response.json();
          if (response.ok && body.thread?.id === id) setThread(body.thread);
        })
        .catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [thread?.id]);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [thread?.messages.length]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!thread || !draft.trim() || sending) return;
    setSending(true);
    setError("");
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "send", threadId: thread.id, body: draft }),
    });
    const body = await response.json().catch(() => ({}));
    setSending(false);
    if (!response.ok) {
      setError(body.error ?? "Could not send that message.");
      return;
    }
    setDraft("");
    setThread(body.thread);
    refreshUnread();
  }

  return (
    <aside className="flex min-h-[28rem] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)]">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-xs font-extrabold text-white">
          {sellerInitials}
          <span className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[#111420] ${online ? "bg-emerald-400" : away ? "bg-amber-400" : "bg-[#8b98a5]"}`} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold text-[#f8fafc]">Chat with {sellerName}</h2>
          <p className="text-xs text-[#94a3b8]">{online ? "Online" : away ? "Away" : "Offline"}</p>
        </div>
      </div>
      <p className="border-b border-white/10 px-4 py-2 text-center text-[11px] text-[#94a3b8]">This chat is private between you and {sellerName}.</p>
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {!ready ? <p className="text-sm text-[#c5ced6]">Checking sign-in…</p> : null}
        {ready && owner ? <p className="text-sm leading-6 text-[#c5ced6]">Buyers chat with you here. Open Messages to reply.</p> : null}
        {ready && !owner && !user ? (
          <div className="rounded-xl bg-[rgba(255,255,255,0.06)] px-3 py-4 text-sm text-[#c5ced6]">
            <p>Sign in to chat with {sellerName} and ask for a booster stream code.</p>
            <Link href={signInHref} className="mt-3 inline-flex h-10 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-white">
              Sign in
            </Link>
          </div>
        ) : null}
        {ready && user && !owner && loading ? <p className="text-sm text-[#c5ced6]">Opening chat…</p> : null}
        {thread?.messages.length === 0 ? <p className="text-sm text-[#c5ced6]">Ask {sellerName} for the watch code for a specific booster stream.</p> : null}
        {thread?.messages.map((message) => (
          <div key={message.id} className={`flex ${message.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${message.mine ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-white" : "bg-[rgba(255,255,255,0.08)] text-[#f8fafc]"}`}>
              <p className="text-sm leading-5 whitespace-pre-wrap">{message.body}</p>
              <p className={`mt-1 text-[10px] ${message.mine ? "text-white/70" : "text-[#94a3b8]"}`}>{when(message.createdAt)}</p>
            </div>
          </div>
        ))}
      </div>
      {error ? <p className="px-4 pb-2 text-sm text-[#fda4af]">{error}</p> : null}
      {ready && user && !owner ? (
        <form onSubmit={(event) => void send(event)} className="flex items-center gap-2 border-t border-white/10 p-3">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Message ${sellerName}`}
            className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white outline-none placeholder:text-[#94a3b8]"
            maxLength={2000}
          />
          <button type="submit" disabled={sending || !draft.trim() || !thread} className="grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-white disabled:opacity-50" aria-label="Send message">
            <Send className="size-4" />
          </button>
        </form>
      ) : (
        <div className="border-t border-white/10 p-3">
          <p className="text-xs text-[#94a3b8]">{owner ? "This chat is for buyers watching a booster stream." : "Sign in to send a message."}</p>
        </div>
      )}
    </aside>
  );
}
