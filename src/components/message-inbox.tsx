"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type Summary = {
  id: string;
  counterpart: string;
  listingTitle: string | null;
  listingHref: string | null;
  preview: string;
  updatedAt: string;
};

type Detail = {
  id: string;
  counterpart: string;
  listingTitle: string | null;
  listingHref: string | null;
  updatedAt: string;
  messages: { id: string; mine: boolean; body: string; createdAt: string }[];
};

function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function MessageInbox({ audience }: { audience: "buyer" | "seller" }) {
  const router = useRouter();
  const search = useSearchParams();
  const box = audience === "seller" ? "seller" : "buyer";
  const seller = search.get("seller") ?? "";
  const kind = search.get("kind") ?? "";
  const listing = search.get("listing") ?? "";
  const threadId = search.get("thread") ?? "";
  const [threads, setThreads] = useState<Summary[]>([]);
  const [active, setActive] = useState<Detail | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadList() {
      const response = await fetch(`/api/messages?box=${box}`);
      const body = await response.json();
      if (cancelled) return;
      if (!response.ok) {
        setError(body.error ?? "Could not load messages.");
        return;
      }
      setThreads(body.threads ?? []);
    }
    async function loadThread(id: string) {
      const response = await fetch(`/api/messages?box=${box}&thread=${encodeURIComponent(id)}`);
      const body = await response.json();
      if (cancelled) return;
      if (!response.ok) {
        setError(body.error ?? "That conversation is not available.");
        setActive(null);
        return;
      }
      setActive(body.thread);
      setError("");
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
      const next = audience === "seller" ? `/seller?view=messages&thread=${body.thread.id}` : `/account/chats?thread=${body.thread.id}`;
      router.replace(next);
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
  }, [seller, kind, listing, threadId, audience, box, router]);

  useEffect(() => {
    if (!active?.id) return;
    const id = active.id;
    const timer = window.setInterval(() => {
      void fetch(`/api/messages?box=${box}&thread=${encodeURIComponent(id)}`)
        .then((response) => response.json())
        .then((body) => {
          if (body.thread?.id === id) setActive(body.thread);
        })
        .catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [active?.id, box]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!active || !draft.trim()) return;
    setSending(true);
    setError("");
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "send", threadId: active.id, body: draft }),
    });
    const body = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(body.error ?? "Could not send that message.");
      return;
    }
    setDraft("");
    setActive(body.thread);
    const list = await fetch(`/api/messages?box=${box}`).then((item) => item.json());
    setThreads(list.threads ?? []);
  }

  function select(id: string) {
    const next = audience === "seller" ? `/seller?view=messages&thread=${id}` : `/account/chats?thread=${id}`;
    router.replace(next);
  }

  return (
    <div className="mt-4 grid gap-3 lg:grid-cols-[280px_minmax(0,1fr)]">
      <ul className="max-h-[32rem] space-y-2 overflow-y-auto rounded-2xl border border-white/10 bg-[#171a21] p-2">
        {threads.length === 0 ? <li className="px-3 py-6 text-sm text-[#c5ced6]">No conversations yet.</li> : null}
        {threads.map((thread) => (
          <li key={thread.id}>
            <button type="button" onClick={() => select(thread.id)} className={`w-full rounded-xl px-3 py-2 text-left ${active?.id === thread.id ? "bg-[#134e4a]" : "hover:bg-white/5"}`}>
              <span className="block truncate text-sm font-bold text-white">{thread.counterpart}</span>
              <span className="mt-0.5 block truncate text-xs text-[#8b98a5]">{thread.listingTitle || thread.preview}</span>
            </button>
          </li>
        ))}
      </ul>
      <section className="flex min-h-80 flex-col rounded-2xl border border-white/10 bg-[#171a21] p-4">
        {active ? (
          <>
            <div>
              <h2 className="text-lg font-extrabold text-white">{active.counterpart}</h2>
              {active.listingTitle && active.listingHref ? (
                <Link href={active.listingHref} className="text-sm font-semibold text-[#22d3ee]">
                  {active.listingTitle}
                </Link>
              ) : (
                <p className="text-sm text-[#8b98a5]">Seller conversation</p>
              )}
            </div>
            <div className="mt-4 flex max-h-96 flex-1 flex-col gap-2 overflow-y-auto">
              {active.messages.length === 0 ? <p className="text-sm text-[#c5ced6]">Send a message to start this conversation.</p> : null}
              {active.messages.map((message) => (
                <p key={message.id} className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6 ${message.mine ? "self-end bg-[#134e4a] text-white" : "self-start bg-[#0f1115] text-[#f4f7f8]"}`}>
                  {message.body}
                  <span className="mt-1 block text-[11px] text-[#8b98a5]">{when(message.createdAt)}</span>
                </p>
              ))}
            </div>
            <form onSubmit={send} className="mt-4 flex gap-2">
              <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} placeholder="Write a message" className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
              <button type="submit" disabled={sending || !draft.trim()} className="h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316] disabled:opacity-60">
                {sending ? "Sending…" : "Send"}
              </button>
            </form>
          </>
        ) : (
          <p className="m-auto max-w-sm text-center text-sm leading-6 text-[#c5ced6]">
            {audience === "seller" ? "Buyer messages about your listings show up here." : "Choose a conversation, or message a seller from their listing."}
          </p>
        )}
        {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
      </section>
    </div>
  );
}
