"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { noteThreadRead, refreshUnread } from "@/components/unread-badge";

type Summary = {
  id: string;
  counterpart: string;
  counterpartInitials?: string;
  role?: "buyer" | "seller";
  listingTitle: string | null;
  listingHref: string | null;
  preview: string;
  updatedAt: string;
  unread: number;
  presence?: "online" | "away" | "offline";
};

type Detail = {
  id: string;
  counterpart: string;
  counterpartInitials?: string;
  counterpartPublicId?: string | null;
  role: "buyer" | "seller";
  listingId: string | null;
  listingTitle: string | null;
  listingHref: string | null;
  listingPriceUsd?: number | null;
  listingGame?: string | null;
  counterpartCompleted?: number;
  counterpartPositiveLabel?: string | null;
  presence?: "online" | "away" | "offline";
  updatedAt: string;
  messages: { id: string; mine: boolean; body: string; listingId: string | null; createdAt: string }[];
};

type FilterId = "all" | "unread" | "buying" | "selling";

function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function dayLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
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
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterId>("all");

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

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return threads.filter((thread) => {
      if (filter === "unread" && thread.unread <= 0) return false;
      if (filter === "buying" && thread.role !== "buyer") return false;
      if (filter === "selling" && thread.role !== "seller") return false;
      if (!needle) return true;
      return `${thread.counterpart} ${thread.listingTitle ?? ""} ${thread.preview}`.toLowerCase().includes(needle);
    });
  }, [threads, query, filter]);

  if (!ready || !user) return <p className="mt-4 text-sm text-[#c5ced6]">Checking sign-in…</p>;

  const emptyInbox = threads.length === 0 && !active;

  return (
    <div className="mt-4 grid min-h-[32rem] gap-3 xl:h-[calc(100vh-12rem)] xl:min-h-[32rem] xl:grid-cols-[280px_minmax(0,1fr)_280px]">
      <aside className={`${active ? "hidden xl:flex" : "flex"} min-h-0 flex-col overflow-hidden rounded-[20px] border border-white/10 bg-[rgba(255,255,255,0.045)] backdrop-blur-md`}>
        <div className="border-b border-white/10 p-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            className="glass-input h-10 w-full px-3 text-sm outline-none placeholder:text-[#94a3b8]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {([
              ["all", "All"],
              ["unread", "Unread"],
              ["buying", "Buying"],
              ["selling", "Selling"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${filter === id ? "border border-[rgba(139,92,246,0.45)] bg-[rgba(139,92,246,0.28)] text-[#ddd6fe]" : "border border-white/10 text-[#c5ced6]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto">
          {visible.length === 0 ? <li className="px-3 py-8 text-sm text-[#c5ced6]">{threads.length === 0 ? "No conversations yet." : "No conversations match that filter."}</li> : null}
          {visible.map((thread) => {
            const selected = active?.id === thread.id;
            return (
              <li key={thread.id} className="border-b border-white/5">
                <button
                  type="button"
                  onClick={() => {
                    noteThreadRead(thread.unread);
                    router.replace(hrefFor(thread.id));
                  }}
                  className={`flex w-full items-start gap-3 px-3 py-3 text-left ${selected ? "border-l-2 border-[#c4b5fd] bg-[rgba(139,92,246,0.14)]" : "border-l-2 border-transparent hover:bg-white/5"}`}
                >
                  <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[rgba(255,255,255,0.06)] text-xs font-bold text-[#f8fafc]">
                    {thread.counterpartInitials || thread.counterpart.slice(0, 1).toUpperCase()}
                    <span className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[rgba(255,255,255,0.045)] ${thread.presence === "online" ? "bg-emerald-400" : thread.presence === "away" ? "bg-amber-400" : "bg-[#8b98a5]"}`} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-[#f8fafc]">{thread.counterpart}</span>
                      {thread.unread > 0 ? <span className="grid min-w-5 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-1.5 text-[0.65rem] font-bold text-[#ffffff]">{thread.unread}</span> : null}
                    </span>
                    <span className="mt-1 block truncate text-xs text-[#c5ced6]">{thread.preview}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-[#94a3b8]">{when(thread.updatedAt)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className={`${active || emptyInbox ? "flex" : "hidden xl:flex"} min-h-0 flex-col overflow-hidden rounded-[20px] border border-white/10 bg-[rgba(255,255,255,0.045)] backdrop-blur-md`}>
        {active ? (
          <>
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <button type="button" onClick={() => router.replace(hrefFor())} className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 text-sm text-white xl:hidden">
                ←
              </button>
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[rgba(255,255,255,0.06)] text-xs font-bold text-[#f8fafc]">
                {active.counterpartInitials || active.counterpart.slice(0, 1).toUpperCase()}
                <span className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[rgba(255,255,255,0.045)] ${active.presence === "online" ? "bg-emerald-400" : active.presence === "away" ? "bg-amber-400" : "bg-[#8b98a5]"}`} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-extrabold text-[#f8fafc]">{active.counterpart}</h2>
                <p className="text-xs text-[#94a3b8]">{active.role === "seller" ? "Buyer" : "Seller"}</p>
              </div>
            </div>
            {active.listingTitle && active.listingHref ? (
              <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl bg-[rgba(255,255,255,0.06)] px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#f8fafc]">{active.listingTitle}</p>
                  {active.listingPriceUsd != null ? (
                    <p className="text-xs text-[#c5ced6]">
                      <Price usd={active.listingPriceUsd} />
                    </p>
                  ) : null}
                </div>
                <Link href={active.listingHref} className="shrink-0 rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 py-1.5 text-xs font-bold text-[#ffffff]">
                  View offer
                </Link>
              </div>
            ) : null}
            <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto px-4 pb-3">
              {active.messages.length === 0 ? <p className="text-sm text-[#c5ced6]">Send a message to start this conversation.</p> : null}
              {active.messages.map((message, index) => {
                const prev = active.messages[index - 1];
                const showDay = !prev || dayLabel(prev.createdAt) !== dayLabel(message.createdAt);
                return (
                  <div key={message.id} className={`flex flex-col ${message.mine ? "items-end" : "items-start"}`}>
                    {showDay ? <p className="mb-2 w-full text-center text-[11px] font-semibold text-[#94a3b8]">{dayLabel(message.createdAt)}</p> : null}
                    <p className={`max-w-[85%] min-w-0 break-words whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-6 [overflow-wrap:anywhere] ${message.mine ? "bg-[#5b5ce6] text-white" : "border border-white/10 bg-[rgba(255,255,255,0.08)] text-[#f8fafc]"}`}>
                      {message.body}
                    </p>
                    <span className="mt-1 text-[11px] text-[#94a3b8]">{when(message.createdAt)}</span>
                  </div>
                );
              })}
            </div>
            <form onSubmit={send} className="flex items-center gap-2 border-t border-white/10 px-4 py-3">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={2000}
                placeholder="Write a message"
                className="glass-input h-11 min-w-0 flex-1 px-4 text-sm outline-none"
              />
              <button type="submit" disabled={sending || !draft.trim()} className="btn-primary h-11 px-4 text-sm disabled:opacity-60">
                {sending ? "Sending…" : "Send"}
              </button>
            </form>
          </>
        ) : (
          <EmptyInbox />
        )}
        {error ? <p className="px-4 pb-3 text-sm text-amber-300">{error}</p> : null}
      </section>

      <aside className="hidden min-h-0 flex-col gap-3 overflow-y-auto xl:flex">
        {active ? (
          <>
            <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
              <h2 className="text-sm font-bold text-[#f8fafc]">Pinned listing</h2>
              {active.listingTitle ? (
                <>
                  <p className="mt-2 text-sm font-semibold text-[#f8fafc]">{active.listingTitle}</p>
                  {active.listingGame ? <p className="mt-1 text-xs text-[#94a3b8]">{active.listingGame}</p> : null}
                  {active.listingPriceUsd != null ? (
                    <p className="mt-2 text-lg font-extrabold text-[#f8fafc]">
                      <Price usd={active.listingPriceUsd} />
                    </p>
                  ) : null}
                  {active.listingHref ? (
                    <Link href={active.listingHref} className="mt-3 inline-flex h-10 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff]">
                      View offer
                    </Link>
                  ) : null}
                </>
              ) : (
                <p className="mt-2 text-sm text-[#c5ced6]">No listing is attached to this conversation.</p>
              )}
            </section>
            <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
              <h2 className="text-sm font-bold text-[#f8fafc]">{active.role === "seller" ? "Buyer snapshot" : "Seller snapshot"}</h2>
              <p className="mt-2 text-sm font-semibold text-[#f8fafc]">{active.counterpart}</p>
              <p className="mt-1 text-xs text-[#c5ced6]">
                {active.counterpartPositiveLabel ? `${active.counterpartPositiveLabel} · ` : ""}
                {active.counterpartCompleted ?? 0} completed orders
              </p>
              {active.counterpartPublicId ? (
                <Link href={`/sellers/${active.counterpartPublicId}`} className="mt-3 inline-block text-sm font-bold text-[#c4b5fd]">
                  View profile
                </Link>
              ) : null}
            </section>
            <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
              <h2 className="text-sm font-bold text-[#f8fafc]">Buyer Protection</h2>
              <p className="mt-2 text-sm leading-6 text-[#c5ced6]">Keep chat and payments on Boostersforyou so your order stays protected.</p>
            </section>
          </>
        ) : (
          <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <h2 className="text-sm font-bold text-[#f8fafc]">Buyer Protection</h2>
            <p className="mt-2 text-sm leading-6 text-[#c5ced6]">Keep chat and payments on Boostersforyou so your order stays protected.</p>
          </section>
        )}
      </aside>
    </div>
  );
}

function EmptyInbox() {
  return (
    <div className="m-auto flex max-w-md flex-col items-center px-6 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-[rgba(255,255,255,0.06)] text-[#c4b5fd]">
        <MessageCircle className="size-7" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-2xl font-extrabold text-[#f8fafc]">Your buyer–seller inbox</h2>
      <p className="mt-2 text-sm leading-6 text-[#c5ced6]">Message a seller from a listing, or open a conversation from Seller Desk.</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Link href="/games" className="inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
          Browse games
        </Link>
        <Link href="/seller" className="text-sm font-bold text-[#c4b5fd]">
          Open Seller Desk
        </Link>
      </div>
      <ul className="mt-6 grid w-full gap-2 text-left text-xs text-[#c5ced6]">
        <li className="rounded-xl bg-[rgba(255,255,255,0.06)] px-3 py-2">Boostersforyou holds payment until you confirm delivery</li>
        <li className="rounded-xl bg-[rgba(255,255,255,0.06)] px-3 py-2">Keep chat and payments on Boostersforyou</li>
        <li className="rounded-xl bg-[rgba(255,255,255,0.06)] px-3 py-2">Dispute from the order if something goes wrong</li>
      </ul>
    </div>
  );
}
