"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { noteThreadRead, refreshUnread } from "@/components/unread-badge";

type Summary = {
  id: string;
  counterpart: string;
  listingTitle: string | null;
  listingHref: string | null;
  preview: string;
  updatedAt: string;
  unread: number;
};

type Detail = {
  id: string;
  counterpart: string;
  role: "buyer" | "seller";
  listingId: string | null;
  listingTitle: string | null;
  listingHref: string | null;
  updatedAt: string;
  messages: { id: string; mine: boolean; body: string; listingId: string | null; createdAt: string }[];
};

function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function MessageInbox({ base }: { base: "messages" | "desk" }) {
  const router = useRouter();
  const search = useSearchParams();
  const { user, ready } = useAuth();
  const seller = search.get("seller") ?? "";
  const kind = search.get("kind") ?? "";
  const listing = search.get("listing") ?? "";
  const threadId = search.get("thread") ?? "";
  const [threads, setThreads] = useState<Summary[]>([]);
  const [active, setActive] = useState<Detail | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  function hrefFor(id?: string) {
    if (base === "desk") return id ? `/seller?view=messages&thread=${id}` : "/seller?view=messages";
    return id ? `/messages?thread=${id}` : "/messages";
  }

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      if (base === "messages") {
        const next = `${window.location.pathname}${window.location.search}`;
        router.replace(`/sign-in?next=${encodeURIComponent(next.startsWith("/") && !next.startsWith("//") ? next : "/messages")}`);
      }
      return;
    }
    let cancelled = false;
    async function loadList() {
      const response = await fetch("/api/messages");
      const body = await response.json();
      if (cancelled || !response.ok) return;
      setThreads(body.threads ?? []);
    }
    async function loadThread(id: string) {
      const response = await fetch(`/api/messages?thread=${encodeURIComponent(id)}`);
      const body = await response.json();
      if (cancelled) return;
      if (response.status === 401) return;
      if (!response.ok) {
        setError(body.error ?? "That conversation is not available.");
        setActive(null);
        return;
      }
      setActive(body.thread);
      setError("");
      await loadList();
      refreshUnread();
    }
    async function open() {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "open", sellerId: seller, listingKind: kind || undefined, listingId: listing || undefined }),
      });
      const body = await response.json();
      if (cancelled) return;
      if (!response.ok) {
        setError(body.error ?? "Could not open that conversation.");
        await loadList();
        return;
      }
      router.replace(hrefFor(body.thread.id));
    }
    if (seller) void open();
    else {
      void loadList();
      if (threadId) void loadThread(threadId);
      else setActive(null);
    }
    return () => {
      cancelled = true;
    };
  }, [ready, user, seller, kind, listing, threadId, base, router]);

  useEffect(() => {
    if (!active?.id) return;
    const id = active.id;
    const timer = window.setInterval(() => {
      void fetch(`/api/messages?thread=${encodeURIComponent(id)}`)
        .then(async (response) => {
          const body = await response.json();
          if (response.ok && body.thread?.id === id) setActive(body.thread);
        })
        .catch(() => undefined);
      void fetch("/api/messages")
        .then(async (response) => {
          const body = await response.json();
          if (response.ok) setThreads(body.threads ?? []);
        })
        .catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [active?.id]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!active || !draft.trim()) return;
    setSending(true);
    setError("");
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "send", threadId: active.id, body: draft, listingId: active.listingId ?? undefined }),
    });
    const body = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(body.error ?? "Could not send that message.");
      return;
    }
    setDraft("");
    setActive(body.thread);
    const list = await fetch("/api/messages").then((item) => item.json());
    setThreads(list.threads ?? []);
  }

  if (!ready || !user) return <p className="mt-4 text-sm text-[#c5ced6]">Checking sign-in…</p>;

  return (
    <div className="mt-4 grid min-h-[32rem] gap-3 lg:grid-cols-[320px_minmax(0,1fr)]">
      <ul className={`${active ? "hidden lg:flex" : "flex"} max-h-[36rem] flex-col gap-1 overflow-y-auto rounded-2xl border border-white/10 bg-[#171a21] p-2`}>
        {threads.length === 0 ? <li className="px-3 py-8 text-sm text-[#c5ced6]">No conversations yet. Message a seller from their listing.</li> : null}
        {threads.map((thread) => (
          <li key={thread.id}>
            <button type="button" onClick={() => { noteThreadRead(thread.unread); router.replace(hrefFor(thread.id)); }} className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left ${active?.id === thread.id ? "bg-[#134e4a]" : "hover:bg-white/5"}`}>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-white">{thread.counterpart}</span>
                  {thread.unread > 0 ? <span className="grid min-w-5 place-items-center rounded-full bg-[#22d3ee] px-1.5 text-[0.65rem] font-bold text-[#041316]">{thread.unread}</span> : null}
                </span>
                {thread.listingTitle ? <span className="mt-1 inline-block max-w-full truncate rounded-full bg-[#0f1115] px-2 py-0.5 text-[11px] font-semibold text-[#22d3ee]">{thread.listingTitle}</span> : null}
                <span className="mt-1 block truncate text-xs text-[#c5ced6]">{thread.preview}</span>
              </span>
              <span className="shrink-0 text-[11px] text-[#8b98a5]">{when(thread.updatedAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      <section className={`${active ? "flex" : "hidden lg:flex"} min-h-80 flex-col rounded-2xl border border-white/10 bg-[#171a21] p-4`}>
        {active ? (
          <>
            <div className="flex items-start gap-3">
              <button type="button" onClick={() => router.replace(hrefFor())} className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 text-sm text-white lg:hidden">
                ←
              </button>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-extrabold text-white">{active.counterpart}</h2>
                <p className="text-xs text-[#8b98a5]">{active.role === "seller" ? "You are the seller" : "You are the buyer"}</p>
              </div>
            </div>
            {active.listingTitle && active.listingHref ? (
              <Link href={active.listingHref} className="mt-3 block rounded-xl border border-[#22d3ee]/40 bg-[#0f1115] px-3 py-2 text-sm font-semibold text-[#22d3ee]">
                {active.listingTitle}
              </Link>
            ) : null}
            <div className="mt-4 flex max-h-[28rem] min-w-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto">
              {active.messages.length === 0 ? <p className="text-sm text-[#c5ced6]">Send a message to start this conversation.</p> : null}
              {active.messages.map((message) => (
                <p key={message.id} className={`max-w-[85%] min-w-0 break-words whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-6 text-[#f4f7f8] [overflow-wrap:anywhere] ${message.mine ? "self-end bg-[#134e4a]" : "self-start bg-[#0f1115]"}`}>
                  {message.body}
                  <span className="mt-1 block text-[11px] text-[#8b98a5]">{when(message.createdAt)}</span>
                </p>
              ))}
            </div>
            <form onSubmit={send} className="mt-4 flex items-end gap-2">
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} rows={3} placeholder="Write a message" className="min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-white/10 bg-[#0f1115] px-3 py-2 text-sm text-[#f4f7f8]" />
              <button type="submit" disabled={sending || !draft.trim()} className="h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316] disabled:opacity-60">
                {sending ? "Sending…" : "Send"}
              </button>
            </form>
          </>
        ) : (
          <p className="m-auto max-w-sm text-center text-sm leading-6 text-[#c5ced6]">Choose a conversation, or message a seller from their listing.</p>
        )}
        {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
      </section>
    </div>
  );
}
