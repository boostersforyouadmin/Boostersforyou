"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";

import { MessageInbox } from "@/components/message-inbox";
import { SellerStorefrontForm } from "@/components/seller-storefront-form";
import { Price } from "@/components/price";
import { UnreadBadge, useUnreadCount } from "@/components/unread-badge";
import { initials, useAuth } from "@/lib/auth";
import { games as siteGames } from "@/lib/catalog";
import { PAYOUT, keepPercent } from "@/lib/marketplace-config";
import type { PayoutBalance } from "@/lib/payouts";
import { realArt } from "@/lib/real-art";

type View = "listings" | "orders" | "payouts" | "messages" | "storefront";

type CurrencyRow = {
  id: string;
  gameSlug: string;
  server: string;
  faction: string;
  rateUsd: number;
  stock: number;
  minOrder: number;
  deliveryMethod: string;
  deliveryTime: string;
  screenshots?: string[];
  paused: boolean;
};

type AccountRow = {
  id: string;
  gameSlug: string;
  title: string;
  description?: string;
  rank: string;
  region: string;
  platform?: string;
  server?: string;
  screenshots?: string[];
  stock?: number;
  priceUsd: number;
  paused: boolean;
};

type CoachRow = { id: string; gameSlug: string; title: string; priceUsd: number; screenshots?: string[]; paused: boolean };
type BoostRow = { id: string; gameSlug: string; title: string; server: string; service: string; priceUsd: number; screenshots?: string[]; paused: boolean };

type CurrencyOrder = {
  id: string;
  orderId: string;
  gameName: string;
  title?: string;
  currency?: string;
  server?: string;
  amount?: number;
  deliveryMethod?: string;
  totalUsd: number;
  netUsd?: number;
  stripeTransferId?: string;
  releasedAt?: string;
  status: "pending_payment" | "paid" | "in_progress" | "delivered" | "completed" | "refunded" | "disputed" | "held" | "delivering" | "released";
};

type CoachOrder = CurrencyOrder & { title?: string; sellerEmail?: string };

type SellerData = {
  application: { status: string; desk?: string } | null;
  stats: { topRanked: boolean };
  balance?: PayoutBalance;
  listings: CurrencyRow[];
  accountListings?: AccountRow[];
  boostListings?: BoostRow[];
  orders: CurrencyOrder[];
  boostOrders?: CurrencyOrder[];
  accountOrders?: CurrencyOrder[];
};

type CoachData = {
  application: { status: string } | null;
  balance?: PayoutBalance;
  listings: CoachRow[];
  orders: CoachOrder[];
};

function gameName(slug: string) {
  return siteGames.find((game) => game.slug === slug)?.name ?? slug;
}

function artFor(slug: string, shots?: string[]) {
  return shots?.find((item) => item.startsWith("/") || item.startsWith("https://")) || realArt(slug).hero?.path || "";
}

const holdNote = "Account sales clear 7 days after the buyer confirms. Boosting, currency, and coaching release on confirmation or 24 hours after delivery.";

export function SellerHub() {
  const { user, ready } = useAuth();
  const unread = useUnreadCount();
  const [view, setView] = useState<View>("listings");
  const [seller, setSeller] = useState<SellerData | null>(null);
  const [coach, setCoach] = useState<CoachData | null>(null);

  async function load() {
    const [sellerResponse, coachResponse] = await Promise.all([
      fetch("/api/marketplace?view=seller"),
      fetch("/api/coaching?view=seller"),
    ]);
    setSeller(await sellerResponse.json());
    setCoach(await coachResponse.json());
  }

  useEffect(() => {
    if (user) void load();
  }, [user]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("view");
    if (requested === "listings" || requested === "orders" || requested === "payouts" || requested === "messages" || requested === "storefront") setView(requested);
  }, []);

  const accounts = seller?.accountListings ?? [];
  const currencies = seller?.listings ?? [];
  const sessions = coach?.listings ?? [];
  const boosts = seller?.boostListings ?? [];
  const currencyOrders = seller?.orders ?? [];
  const accountOrders = seller?.accountOrders ?? [];
  const boostOrders = seller?.boostOrders ?? [];
  const coachOrders = (coach?.orders ?? []).filter((order) => order.sellerEmail === user?.email);
  const toDeliver = [...currencyOrders, ...accountOrders, ...boostOrders, ...coachOrders].filter((order) => order.status === "held" || order.status === "paid");
  const approved = seller?.application?.status === "approved" || coach?.application?.status === "approved";
  const activeAccounts = accounts.filter((row) => !row.paused).length;
  const activeBoosts = boosts.filter((row) => !row.paused).length;
  const activeCurrency = currencies.filter((row) => !row.paused).length;
  const activeCoach = sessions.filter((row) => !row.paused).length;
  const active = activeAccounts + activeBoosts + activeCurrency + activeCoach;

  if (!ready) return <p className="px-4 py-16 text-sm text-[#c5ced6]">Loading…</p>;
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-3xl font-extrabold text-white">Seller Desk</h1>
        <p className="mt-3 text-sm text-[#c5ced6]">Create a seller account to post listings.</p>
        <Link href="/become-a-seller" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">Create a seller account</Link>
      </div>
    );
  }

  const tabs: Array<[View, string]> = [["listings", "Listings"], ["orders", "Orders"], ["payouts", "Payouts"], ["messages", "Messages"], ["storefront", "Storefront"]];

  return (
    <div className="site-shell min-w-0 py-6 pb-28">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">Seller Desk</h1>
          <p className="mt-1 text-sm text-[#c5ced6]">Manage your listings, orders, and payouts in one place.</p>
        </div>
        <p className="flex items-center gap-2 text-sm text-white">
          <span className="grid size-9 place-items-center rounded-full bg-[rgba(139,92,246,0.28)] text-xs font-bold text-[#c4b5fd]">{initials(user.name)}</span>
          <span>{user.name}<span className="block text-xs text-[#8b98a5]">Seller account</span></span>
        </p>
      </div>
      <Link href="/seller/new" className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-[#ffffff] sm:hidden">+ New Listing</Link>
      {!approved ? <p className="mt-4 text-sm text-[#c5ced6]">This account is not a seller yet. <Link href="/become-a-seller" className="font-bold text-[#c4b5fd]">Activate your seller account</Link>.</p> : null}
      <div className="mt-5 flex items-center justify-between gap-3 border-b border-white/10">
        <div className="flex min-w-0 gap-1 overflow-x-auto">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setView(id)} className={`inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-semibold ${view === id ? "border-[#c4b5fd] text-white" : "border-transparent text-[#8b98a5]"}`}>
              {label}{id === "listings" ? ` ${active}` : ""}
              {id === "messages" ? <UnreadBadge count={unread} /> : null}
            </button>
          ))}
        </div>
        <Link href="/seller/new" className="mb-2 hidden h-11 shrink-0 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff] sm:inline-flex">+ New Listing</Link>
      </div>
      {view === "listings" ? (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Active listings" value={String(active)} note={[activeAccounts ? `${activeAccounts} Account` : "", activeBoosts ? `${activeBoosts} Boosting` : "", activeCurrency ? `${activeCurrency} Currency` : "", activeCoach ? `${activeCoach} Coaching` : ""].filter(Boolean).join(" · ") || "None yet"} />
            <Stat label="Orders to deliver" value={String(toDeliver.length)} note={toDeliver.length ? "Paid, waiting on you" : "Nothing waiting right now"} />
            <Stat label="Pending" value={<Price usd={(seller?.balance?.pendingUsd ?? 0) + (coach?.balance?.pendingUsd ?? 0)} />} note="7d Accounts · 24h Other" />
            <Stat label="Available" value={<Price usd={(seller?.balance?.availableUsd ?? 0) + (coach?.balance?.availableUsd ?? 0)} />} note="Ready to withdraw" />
          </div>
          <Listings accounts={accounts} currencies={currencies} sessions={sessions} boosts={boosts} onChange={() => load()} />
          <p className="mt-3 text-xs text-[#8b98a5]">{holdNote}</p>
        </>
      ) : null}
      {view === "orders" ? <Orders currencyOrders={currencyOrders} accountOrders={accountOrders} boostOrders={boostOrders} coachOrders={coachOrders} onChange={() => load()} /> : null}
      {view === "payouts" ? <Payouts seller={seller?.balance} coach={coach?.balance} top={seller?.stats.topRanked} orders={[...currencyOrders, ...accountOrders, ...boostOrders, ...coachOrders]} /> : null}
      {view === "messages" ? (
        <section className="mt-6">
          <h2 className="text-2xl font-extrabold text-white">Messages</h2>
          <Suspense fallback={<p className="mt-3 text-sm text-[#c5ced6]">Loading messages…</p>}>
            <MessageInbox base="desk" />
          </Suspense>
        </section>
      ) : null}
      {view === "storefront" ? (
        <SellerStorefrontForm
          listings={[
            ...accounts.map((row) => ({ id: row.id, title: row.title })),
            ...boosts.map((row) => ({ id: row.id, title: row.title })),
            ...sessions.map((row) => ({ id: row.id, title: row.title })),
            ...currencies.map((row) => ({ id: row.id, title: `${row.server} currency` })),
          ]}
        />
      ) : null}
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      <p className="text-sm text-[#8b98a5]">{label}</p>
      <p className="mt-1 truncate text-2xl font-extrabold text-white">{value}</p>
      <p className="mt-1 text-xs text-[#8b98a5]">{note}</p>
    </div>
  );
}

function Listings({ accounts, currencies, sessions, boosts, onChange }: { accounts: AccountRow[]; currencies: CurrencyRow[]; sessions: CoachRow[]; boosts: BoostRow[]; onChange: () => void }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  async function pause(kind: "currency" | "account" | "boost" | "session", id: string, paused: boolean) {
    await fetch(kind === "session" ? "/api/coaching" : "/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: kind === "currency" ? "pause-listing" : kind === "boost" ? "pause-boost" : kind === "session" ? "pause-listing" : "pause-account", id, paused }),
    });
    onChange();
  }
  async function remove(kind: "currency" | "account" | "boost" | "session", id: string) {
    await fetch(kind === "session" ? "/api/coaching" : "/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: kind === "account" ? "delete-account" : kind === "boost" ? "delete-boost" : "delete-listing", id }),
    });
    onChange();
  }
  const rows = useMemo(() => [
    ...currencies.map((row) => ({ id: row.id, kind: "Currency" as const, key: "currency" as const, name: gameName(row.gameSlug), detail: `${row.server}${row.faction ? ` · ${row.faction}` : ""}`, price: row.rateUsd, paused: row.paused, image: artFor(row.gameSlug, row.screenshots) })),
    ...accounts.map((row) => ({ id: row.id, kind: "Accounts" as const, key: "account" as const, name: row.title, detail: `${gameName(row.gameSlug)} · ${row.platform || "PC"} · ${row.region}`, price: row.priceUsd, paused: row.paused, image: artFor(row.gameSlug, row.screenshots) })),
    ...boosts.map((row) => ({ id: row.id, kind: "Boosting" as const, key: "boost" as const, name: row.title, detail: `${gameName(row.gameSlug)} · ${row.server}`, price: row.priceUsd, paused: row.paused, image: artFor(row.gameSlug, row.screenshots) })),
    ...sessions.map((row) => ({ id: row.id, kind: "Coaching" as const, key: "session" as const, name: row.title, detail: gameName(row.gameSlug), price: row.priceUsd, paused: row.paused, image: artFor(row.gameSlug, row.screenshots) })),
  ], [accounts, currencies, sessions, boosts]);
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    if (filter !== "All" && row.kind !== filter) return false;
    if (!needle) return true;
    return `${row.name} ${row.detail}`.toLowerCase().includes(needle);
  });
  return (
    <section className="mt-4 min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {["All", "Boosting", "Accounts", "Currency", "Coaching"].map((item) => (
            <button key={item} type="button" onClick={() => setFilter(item)} className={`h-9 shrink-0 rounded-full px-3 text-sm font-semibold ${filter === item ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-white" : "bg-[rgba(255,255,255,0.045)] text-white"}`}>{item}</button>
          ))}
        </div>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your listings" className="h-10 w-full rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm text-white sm:max-w-xs" />
      </div>
      {visible.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-4 py-10 text-center">
          <p className="text-sm text-[#c5ced6]">{rows.length === 0 ? "You have no listings yet." : "No listings match that filter."}</p>
          {rows.length === 0 ? <Link href="/seller/new" className="mt-4 inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">+ Create your first listing</Link> : null}
        </div>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden">
            {visible.map((row) => (
              <li key={`${row.kind}-${row.id}`} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-3">
                <div className="flex gap-3">
                  {row.image ? <img src={row.image} alt="" className="size-16 shrink-0 rounded-lg object-cover" /> : <span className="size-16 shrink-0 rounded-lg bg-[#0b0d14]" />}
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{row.name}</p>
                    <p className="text-xs text-[#8b98a5]">{row.detail}</p>
                    <p className="mt-1 text-sm text-white"><Price usd={row.price} /> · <span className={row.paused ? "text-[#8b98a5]" : "text-emerald-300"}>{row.paused ? "Paused" : "Active"}</span></p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Link href={`/seller/new?id=${row.id}&kind=${row.key}`} className="inline-flex h-10 items-center justify-center rounded-lg border border-white/10 text-sm font-semibold text-white">Edit</Link>
                  <button type="button" onClick={() => pause(row.key, row.id, !row.paused)} className="h-10 rounded-lg border border-white/10 text-sm font-semibold text-white">{row.paused ? "Resume" : "Pause"}</button>
                  <button type="button" onClick={() => remove(row.key, row.id)} className="h-10 rounded-lg border border-red-400/40 text-sm font-semibold text-red-300">Delete</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-white/10 md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs text-[#8b98a5]"><tr><th className="px-3 py-3">Listing</th><th>Category</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={`${row.kind}-${row.id}`} className="border-t border-white/10 text-white">
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-3">
                        {row.image ? <img src={row.image} alt="" className="size-12 rounded-lg object-cover" /> : <span className="size-12 rounded-lg bg-[#0b0d14]" />}
                        <span>{row.name}<span className="block text-xs text-[#8b98a5]">{row.detail}</span></span>
                      </span>
                    </td>
                    <td><span className="rounded-full bg-[rgba(139,92,246,0.28)] px-2 py-1 text-xs font-bold text-[#c4b5fd]">{row.kind}</span></td>
                    <td><Price usd={row.price} /></td>
                    <td className={row.paused ? "text-[#8b98a5]" : "text-emerald-300"}>{row.paused ? "Paused" : "Active"}</td>
                    <td className="space-x-2 whitespace-nowrap">
                      <Link href={`/seller/new?id=${row.id}&kind=${row.key}`} className="inline-flex h-9 items-center rounded-lg border border-white/10 px-3">Edit</Link>
                      <button type="button" onClick={() => pause(row.key, row.id, !row.paused)} className="h-9 rounded-lg border border-white/10 px-3">{row.paused ? "Resume" : "Pause"}</button>
                      <button type="button" onClick={() => remove(row.key, row.id)} className="h-9 rounded-lg border border-red-400/40 px-3 text-red-300">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Orders(
{ currencyOrders, accountOrders, boostOrders, coachOrders, onChange }: { currencyOrders: CurrencyOrder[]; accountOrders: CurrencyOrder[]; boostOrders: CurrencyOrder[]; coachOrders: CoachOrder[]; onChange: () => void }) {
  const [filter, setFilter] = useState("All");
  const rows = [
    ...currencyOrders.map((order) => ({ ...order, kind: "currency" as const, item: `${order.gameName} ${order.currency ?? ""}`.trim(), detail: `${(order.amount ?? 0).toLocaleString()} · ${order.deliveryMethod ?? "Delivery"}` })),
    ...accountOrders.map((order) => ({ ...order, kind: "account" as const, item: order.title || order.gameName, detail: "Account" })),
    ...boostOrders.map((order) => ({ ...order, kind: "boost" as const, item: order.title || order.gameName, detail: "Boosting" })),
    ...coachOrders.map((order) => ({ ...order, kind: "coaching" as const, item: order.title || order.gameName, detail: "Coaching session" })),
  ].filter((order) => {
    if (filter === "To deliver") return order.status === "held" || order.status === "paid";
    if (filter === "Delivering") return order.status === "delivering" || order.status === "in_progress";
    if (filter === "Completed") return order.status === "delivered" || order.status === "released" || order.status === "completed";
    if (filter === "Disputed") return order.status === "disputed";
    return true;
  });
  async function sent(kind: "currency" | "coaching" | "account" | "boost", id: string) {
    const path = kind === "coaching" ? "/api/coaching" : "/api/marketplace";
    const action = kind === "account" ? "account-sent" : kind === "boost" ? "boost-sent" : "sent";
    await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, id }),
    });
    onChange();
  }
  const label = (status: string) =>
    status === "held" || status === "paid" ? "To deliver" : status === "delivering" || status === "in_progress" ? "Delivering" : status === "disputed" ? "Disputed" : status === "refunded" ? "Refunded" : status === "pending_payment" ? "Awaiting payment" : "Completed";
  return (
    <section className="mt-6">
      <h1 className="text-4xl font-extrabold text-white">Sold orders</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">Deliver only after the order is paid. Mark it sent when the buyer has it. Account sales stay pending for 7 days after the buyer confirms. Boosting, currency, and coaching release on confirmation or 24 hours after delivery.</p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {["All", "To deliver", "Delivering", "Completed", "Disputed"].map((item) => <button key={item} type="button" onClick={() => setFilter(item)} className={`h-9 shrink-0 rounded-full px-3 text-sm font-semibold ${filter === item ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "bg-[rgba(255,255,255,0.045)] text-white"}`}>{item}</button>)}
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[680px] text-left text-sm text-white">
          <thead className="text-[#8b98a5]"><tr><th className="px-3 py-3">Order</th><th>Item</th><th>Sale</th><th>You receive</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td className="px-3 py-4 text-[#c5ced6]" colSpan={6}>No sold orders yet.</td></tr> : null}
            {rows.map((order) => (
              <tr key={order.id} className="border-t border-white/10">
                <td className="px-3 py-3 text-[#c4b5fd]">{order.orderId}</td>
                <td>{order.item}<span className="block text-xs text-[#8b98a5]">{order.detail}</span></td>
                <td><Price usd={order.totalUsd} /></td>
                <td>{order.netUsd != null ? <Price usd={order.netUsd} /> : "—"}</td>
                <td>{label(order.status)}</td>
                <td>{order.status === "held" || order.status === "paid" ? <button type="button" onClick={() => sent(order.kind, order.id)} className="h-9 rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff]">Mark sent</button> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PayoutSetup({ orders }: { orders: CurrencyOrder[] }) {
  const [ready, setReady] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<Array<{ id: string; orderId: string; amountUsd: number; createdAt: string }>>([]);

  useEffect(() => {
    void fetch("/api/stripe/connect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "status" }),
    })
      .then((response) => response.json())
      .then((body) => {
        setReady(Boolean(body.connect?.ready));
        if (Array.isArray(body.payouts)) setHistory(body.payouts);
      })
      .catch(() => setReady(false));
  }, []);

  const recorded = new Map(history.map((item) => [item.orderId, item]));
  for (const order of orders) {
    if (order.stripeTransferId && !recorded.has(order.orderId)) {
      recorded.set(order.orderId, { id: order.stripeTransferId, orderId: order.orderId, amountUsd: order.netUsd ?? order.totalUsd, createdAt: order.releasedAt ?? "" });
    }
  }
  const payouts = [...recorded.values()];

  async function start(action: "onboard" | "dashboard") {
    setMessage("");
    const response = await fetch("/api/stripe/connect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const body = await response.json();
    if (!response.ok || !body.url) {
      setMessage(body.error ?? "Payments coming soon");
      return;
    }
    window.location.href = body.url;
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
        <p className="font-bold text-white">{ready ? "Stripe payouts are enabled." : "Connect Stripe to receive orders."}</p>
        <p className="mt-1 text-sm text-[#c5ced6]">{ready ? "Open your Stripe Express dashboard to see bank payouts." : "Buyers can pay you only after charges and payouts are both enabled. If Stripe is not connected on this site yet, setup stays closed."}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void start("onboard")} className="h-11 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">Set up payouts</button>
          {ready ? <button type="button" onClick={() => void start("dashboard")} className="h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Stripe dashboard</button> : null}
        </div>
        {message ? <p className="mt-2 text-sm text-amber-300">{message}</p> : null}
      </div>
      <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
        <h2 className="font-bold text-white">Payout history</h2>
        {payouts.length === 0 ? <p className="mt-2 text-sm text-[#c5ced6]">No Stripe transfers yet. Transfers appear here after the hold ends and Stripe sends the seller share.</p> : (
          <ul className="mt-3 space-y-2 text-sm text-white">
            {payouts.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 border-t border-white/10 py-2">
                <span>{item.orderId}<span className="block text-xs text-[#8b98a5]">{item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-GB") : "Transferred"}</span></span>
                <Price usd={item.amountUsd} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Payouts({ seller, coach, top, orders }: { seller?: PayoutBalance; coach?: PayoutBalance; top?: boolean; orders: CurrencyOrder[] }) {
  const pending = (seller?.pendingUsd ?? 0) + (coach?.pendingUsd ?? 0);
  const available = (seller?.availableUsd ?? 0) + (coach?.availableUsd ?? 0);
  return (
    <section className="mt-6 max-w-xl text-sm leading-6 text-[#c5ced6]">
      <h1 className="text-4xl font-extrabold text-white">Payouts</h1>
      <p className="mt-3">You set your own price. The site fee is {100 - keepPercent(PAYOUT.seller.keep)}% per completed order, so you keep {keepPercent(top ? PAYOUT.seller.topKeep : PAYOUT.seller.keep)}%{top ? " (top seller)" : ""}. After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating, the fee drops to {100 - keepPercent(PAYOUT.seller.topKeep)}%. Boosting, accounts, currency, and coaching use this fee. Tips are yours in full.</p>
      <p className="mt-2">{holdNote}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stat label="Pending" value={<Price usd={pending} />} note="Waiting on the hold" />
        <Stat label="Available" value={<Price usd={available} />} note={seller?.nextPayout ?? coach?.nextPayout ?? "Paid through Stripe after the hold"} />
      </div>
      <p className="mt-3">{seller?.reason ?? coach?.reason ?? holdNote}</p>
      <PayoutSetup orders={orders} />
    </section>
  );
}
