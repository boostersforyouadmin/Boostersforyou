"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { CreateListing, type ListingDraft, type ListingMode } from "@/components/create-listing";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { games as siteGames } from "@/lib/catalog";
import { listCurrency, type CurrencyListing } from "@/lib/currency-market";
import { PAYOUT, keepPercent } from "@/lib/marketplace-config";
import type { PayoutBalance } from "@/lib/payouts";

type View = "overview" | "listings" | "orders" | "payouts" | "messages";
type Tab = "overall" | "currency" | "accounts" | "coaching" | "boosting";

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
  highlights?: string;
  skins: string;
  agents: string;
  screenshots?: string[];
  stock?: number;
  priceUsd: number;
  deliveryMode?: "manual" | "instant";
  deliveryEta?: string;
  privateNote?: string;
  deliveryMethod: string;
  paused: boolean;
};

type CoachRow = { id: string; gameSlug: string; title: string; description?: string; priceUsd: number; region?: string; language?: string; rank?: string; availability?: string; paused: boolean };
type BoostRow = { id: string; gameSlug: string; title: string; description?: string; server: string; service: string; priceUsd: number; currentRank?: string; targetRank?: string; eta?: string; paused: boolean };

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

type CoachOrder = CurrencyOrder & { title?: string };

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
  orders: Array<CoachOrder & { sellerEmail?: string; status: string }>;
};

function gameName(slug: string) {
  return siteGames.find((game) => game.slug === slug)?.name ?? slug;
}

function modeFor(tab: Tab): ListingMode | null {
  if (tab === "accounts") return "account";
  if (tab === "coaching") return "session";
  if (tab === "boosting") return "boost";
  if (tab === "currency") return "currency";
  return null;
}

const holdNote = "Account sales clear 7 days after confirmation. Other sales release on confirmation or 24 hours after delivery.";
const paidNote = "Paid through Stripe after the hold";

export function SellerHub() {
  const { user, ready } = useAuth();
  const [view, setView] = useState<View>("overview");
  const [tab, setTab] = useState<Tab>("overall");
  const [seller, setSeller] = useState<SellerData | null>(null);
  const [coach, setCoach] = useState<CoachData | null>(null);
  const [creating, setCreating] = useState<ListingMode | null>(null);
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const [error, setError] = useState("");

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
    if (requested === "overview" || requested === "listings" || requested === "orders" || requested === "payouts" || requested === "messages") {
      setView(requested);
    }
  }, []);

  useEffect(() => {
    if (!creating) return;
    const next = modeFor(tab);
    if (next && next !== creating) {
      setDraft(null);
      setCreating(next);
    }
  }, [tab, creating]);

  const currencyGames = listCurrency();
  const accounts = seller?.accountListings ?? [];
  const currencies = seller?.listings ?? [];
  const sessions = coach?.listings ?? [];
  const currencyOrders = seller?.orders ?? [];
  const accountOrders = seller?.accountOrders ?? [];
  const boostOrders = seller?.boostOrders ?? [];
  const coachOrders = (coach?.orders ?? []).filter((order) => order.sellerEmail === user?.email);
  const toDeliver = [...currencyOrders, ...accountOrders, ...boostOrders, ...coachOrders].filter((order) => order.status === "held" || order.status === "paid");
  const approved = seller?.application?.status === "approved" || coach?.application?.status === "approved";

  if (!ready) return <p className="px-4 py-16 text-sm text-[#c5ced6]">Loading…</p>;
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-3xl font-extrabold text-white">Seller desk</h1>
        <p className="mt-3 text-sm text-[#c5ced6]">Create a seller account to post listings. No application, and no waiting for approval.</p>
        <Link href="/become-a-seller" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">Create a seller account</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="min-w-0">
        <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">SELLER</p>
        <p className="mt-1 text-lg font-extrabold text-white">Seller desk</p>
        <p className="text-xs text-[#8b98a5]">Approved boosting, accounts, currency, coaching</p>
        <nav className="mt-4 flex max-w-full gap-2 overflow-x-auto lg:flex-col">
          <NavButton current={view} id="overview" onClick={setView}>Overview</NavButton>
          <NavButton current={view} id="listings" onClick={setView}>My listings</NavButton>
          <NavButton current={view} id="orders" onClick={setView} badge={toDeliver.length}>Sold orders</NavButton>
          <NavButton current={view} id="payouts" onClick={setView}>Payouts</NavButton>
          <NavButton current={view} id="messages" onClick={setView}>Messages</NavButton>
        </nav>
      </aside>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs tab={tab} onChange={setTab} />
          {view !== "orders" && view !== "payouts" && view !== "messages" ? (
            <button
              type="button"
              onClick={() => { setDraft(null); setCreating(modeFor(tab) ?? "currency"); if (tab === "overall") setTab("currency"); }}
              className="h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]"
            >
              {tab === "coaching" ? "Create session" : "Create listing"}
            </button>
          ) : null}
        </div>
        {!approved ? <p className="mt-4 text-sm text-[#c5ced6]">This account is not a seller yet. <Link href="/become-a-seller" className="font-bold text-[#22d3ee]">Activate your seller account</Link>.</p> : null}
        {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
        {creating && user ? (
          <CreateListing
            key={`${creating}-${draft?.id ?? "new"}`}
            mode={creating}
            draft={draft}
            onCategory={(next) => { setDraft(null); setCreating(next); setTab(next === "account" ? "accounts" : next === "session" ? "coaching" : next === "boost" ? "boosting" : "currency"); }}
            onClose={() => { setCreating(null); setDraft(null); }}
            onSaved={async () => { setCreating(null); setDraft(null); await load(); setView("listings"); }}
            onError={setError}
          />
        ) : null}
        {view === "overview" && tab === "overall" ? <Overall seller={seller} accounts={accounts} currencies={currencies} sessions={sessions} boosts={seller?.boostListings ?? []} currencyOrders={currencyOrders} accountOrders={accountOrders} boostOrders={boostOrders} coachOrders={coachOrders} /> : null}
        {view === "overview" && tab === "currency" ? <TypeOverview title="Currency" blurb="Only your currency sales." active={currencies.filter((row) => !row.paused).length} paused={currencies.filter((row) => row.paused).length} deliver={currencyOrders.filter((order) => order.status === "held" || order.status === "paid").length} balance={seller?.balance} pendingNote="Releases on confirmation or 24 hours after delivery" /> : null}
        {view === "overview" && tab === "accounts" ? <TypeOverview title="Accounts" blurb="Only your account sales." active={accounts.filter((row) => !row.paused).length} paused={accounts.filter((row) => row.paused).length} deliver={accountOrders.filter((order) => order.status === "held" || order.status === "paid").length} balance={seller?.balance} pendingNote="Clears 7 days after the buyer confirms" /> : null}
        {view === "overview" && tab === "boosting" ? <TypeOverview title="Boosting" blurb="Only your boosting offers." active={(seller?.boostListings ?? []).filter((row) => !row.paused).length} paused={(seller?.boostListings ?? []).filter((row) => row.paused).length} deliver={boostOrders.filter((order) => order.status === "held" || order.status === "paid").length} balance={seller?.balance} pendingNote="Releases on confirmation or 24 hours after delivery" /> : null}
        {view === "overview" && tab === "coaching" ? <CoachOverview sessions={sessions} orders={coachOrders} balance={coach?.balance} /> : null}
        {view === "listings" ? (
          <Listings
            tab={tab}
            currencies={currencies}
            accounts={accounts}
            sessions={sessions}
            boosts={seller?.boostListings ?? []}
            games={currencyGames}
            onEdit={(next) => { setDraft(next); setCreating(next.mode); setView("listings"); }}
            onChange={() => load()}
          />
        ) : null}
        {view === "orders" ? <Orders currencyOrders={currencyOrders} accountOrders={accountOrders} boostOrders={boostOrders} coachOrders={coachOrders} onChange={() => load()} /> : null}
        {view === "payouts" ? <Payouts seller={seller?.balance} coach={coach?.balance} top={seller?.stats.topRanked} orders={[...currencyOrders, ...accountOrders, ...boostOrders, ...coachOrders]} /> : null}
        {view === "messages" ? (
          <section className="mt-6">
            <h1 className="text-4xl font-extrabold text-white">Messages</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#c5ced6]">Order messages are not stored on this desk yet. When a buyer writes about an order, it will show here. Delivery notes stay on the order itself.</p>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function NavButton({ current, id, onClick, badge, children }: { current: View; id: View; onClick: (id: View) => void; badge?: number; children: string }) {
  const on = current === id;
  return (
    <button type="button" onClick={() => onClick(id)} className={`flex shrink-0 items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold lg:shrink ${on ? "bg-[#134e4a] text-white" : "text-[#c5ced6]"}`}>
      {children}
      {badge ? <span className="ml-2 rounded-full bg-[#22d3ee] px-1.5 text-xs font-bold text-[#041316]">{badge}</span> : null}
    </button>
  );
}

function Tabs({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  const items: Array<[Tab, string]> = [["overall", "Overall"], ["currency", "Currency"], ["accounts", "Accounts"], ["coaching", "Coaching"], ["boosting", "Boosting"]];
  return (
    <div className="grid w-full max-w-3xl grid-cols-2 gap-1 rounded-xl bg-[#171a21] p-1 sm:grid-cols-5">
      {items.map(([id, label]) => (
        <button key={id} type="button" onClick={() => onChange(id)} className={`h-10 rounded-lg text-sm font-semibold ${tab === id ? "bg-[#22d3ee] text-[#041316]" : "text-[#c5ced6]"}`}>{label}</button>
      ))}
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: React.ReactNode; note: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
      <p className="text-sm text-[#8b98a5]">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-white">{value}</p>
      <p className="mt-1 text-xs text-[#8b98a5]">{note}</p>
    </div>
  );
}

function Overall({ seller, accounts, currencies, sessions, boosts, currencyOrders, accountOrders, boostOrders, coachOrders }: { seller: SellerData | null; accounts: AccountRow[]; currencies: CurrencyRow[]; sessions: CoachRow[]; boosts: BoostRow[]; currencyOrders: CurrencyOrder[]; accountOrders: CurrencyOrder[]; boostOrders: CurrencyOrder[]; coachOrders: CoachOrder[] }) {
  const active = currencies.filter((row) => !row.paused).length + accounts.filter((row) => !row.paused).length + sessions.filter((row) => !row.paused).length + boosts.filter((row) => !row.paused).length;
  const deliver = [...currencyOrders, ...accountOrders, ...boostOrders, ...coachOrders].filter((order) => order.status === "held" || order.status === "paid").length;
  const pending = (seller?.balance?.pendingUsd ?? 0);
  const available = seller?.balance?.availableUsd ?? 0;
  return (
    <section className="mt-6">
      <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">SELLER</p>
      <h1 className="mt-1 text-4xl font-extrabold text-white">Overall</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">Everything you sell, across boosting, accounts, currency, and coaching.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active listings" value={String(active)} note="Across all four" />
        <Stat label="Orders to deliver" value={String(deliver)} note="Paid, waiting on you" />
        <Stat label="Pending" value={<Price usd={pending} />} note={holdNote} />
        <Stat label="Available" value={<Price usd={available} />} note={paidNote} />
      </div>
      <TypeTable currencies={currencies} accounts={accounts} sessions={sessions} boosts={boosts} currencyOrders={currencyOrders} accountOrders={accountOrders} boostOrders={boostOrders} coachOrders={coachOrders} seller={seller} />
    </section>
  );
}

function waiting(orders: { status: string }[]) {
  return orders.filter((order) => order.status === "held" || order.status === "paid").length;
}

function TypeTable({ currencies, accounts, sessions, boosts, currencyOrders, accountOrders, boostOrders, coachOrders, seller }: { currencies: CurrencyRow[]; accounts: AccountRow[]; sessions: CoachRow[]; boosts: BoostRow[]; currencyOrders: CurrencyOrder[]; accountOrders: CurrencyOrder[]; boostOrders: CurrencyOrder[]; coachOrders: CoachOrder[]; seller: SellerData | null }) {
  const keep = `${keepPercent(seller?.stats.topRanked ? PAYOUT.seller.topKeep : PAYOUT.seller.keep)}%`;
  const rows = [
    ["Boosting", boosts.filter((row) => !row.paused).length, waiting(boostOrders), 0, 0, keep],
    ["Accounts", accounts.filter((row) => !row.paused).length, waiting(accountOrders), 0, 0, keep],
    ["Currency", currencies.filter((row) => !row.paused).length, waiting(currencyOrders), seller?.balance?.pendingUsd ?? 0, seller?.balance?.availableUsd ?? 0, keep],
    ["Coaching", sessions.filter((row) => !row.paused).length, waiting(coachOrders), 0, 0, keep],
  ] as const;
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full text-left text-sm">
        <thead className="text-[#8b98a5]"><tr><th className="px-3 py-3">Type</th><th>Active listings</th><th>Orders to deliver</th><th>Pending</th><th>Available</th><th>You keep</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-t border-white/10 text-white">
              <td className="px-3 py-3"><span className="rounded-full bg-[#134e4a] px-2 py-1 text-xs font-bold text-[#22d3ee]">{row[0]}</span></td>
              <td>{row[1]}</td><td>{row[2]}</td><td><Price usd={row[3]} /></td><td><Price usd={row[4]} /></td><td>{row[5]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TypeOverview({ title, blurb, active, paused, deliver, balance, pendingNote }: { title: string; blurb: string; active: number; paused: number; deliver: number; balance?: PayoutBalance; pendingNote: string }) {
  return (
    <section className="mt-6">
      <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">{title.toUpperCase()}</p>
      <h1 className="mt-1 text-4xl font-extrabold text-white">{title}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{blurb}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active listings" value={String(active)} note={paused ? `${paused} paused` : "None paused"} />
        <Stat label="Orders to deliver" value={String(deliver)} note="Paid, waiting on you" />
        <Stat label="Pending" value={<Price usd={balance?.pendingUsd ?? 0} />} note={pendingNote} />
        <Stat label="Available" value={<Price usd={balance?.availableUsd ?? 0} />} note={paidNote} />
      </div>
    </section>
  );
}

function CoachOverview({ sessions, orders, balance }: { sessions: CoachRow[]; orders: CoachOrder[]; balance?: PayoutBalance }) {
  return (
    <section className="mt-6">
      <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">COACHING</p>
      <h1 className="mt-1 text-4xl font-extrabold text-white">Coaching</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">Only your coaching sessions. You set the price. The site fee is {100 - keepPercent(PAYOUT.seller.keep)}% per completed order, so you keep {keepPercent(PAYOUT.seller.keep)}%. After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating, the fee drops to {100 - keepPercent(PAYOUT.seller.topKeep)}%. Coaching releases when the buyer confirms, or 24 hours after delivery.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active sessions" value={String(sessions.filter((row) => !row.paused).length)} note="Listed for buyers" />
        <Stat label="Sessions booked" value={String(orders.filter((order) => order.status === "held" || order.status === "paid").length)} note="Waiting to be delivered" />
        <Stat label="Pending" value={<Price usd={balance?.pendingUsd ?? 0} />} note="Releases on confirmation or 24 hours after delivery" />
        <Stat label="Available" value={<Price usd={balance?.availableUsd ?? 0} />} note={paidNote} />
      </div>
    </section>
  );
}

function Listings({ tab, currencies, accounts, sessions, boosts, games, onEdit, onChange }: { tab: Tab; currencies: CurrencyRow[]; accounts: AccountRow[]; sessions: CoachRow[]; boosts: BoostRow[]; games: CurrencyListing[]; onEdit: (draft: ListingDraft) => void; onChange: () => void }) {
  const [filter, setFilter] = useState("All");
  const filters = ["All", "Active", "Paused", "Boosting", "Accounts", "Currency", "Coaching"];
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
  const rows = [
    ...currencies.map((row) => ({ id: row.id, kind: "Currency" as const, name: games.find((game) => game.slug === row.gameSlug)?.name ?? gameName(row.gameSlug), detail: `${row.server}${row.faction ? ` · ${row.faction}` : ""} · ${row.deliveryMethod}`, price: `$${row.rateUsd}`, stock: String(row.stock), paused: row.paused, draft: { id: row.id, mode: "currency" as const, gameSlug: row.gameSlug, server: row.server, faction: row.faction, rateUsd: row.rateUsd, stock: row.stock, minOrder: row.minOrder, deliveryMethod: row.deliveryMethod, deliveryTime: row.deliveryTime } })),
    ...accounts.map((row) => ({ id: row.id, kind: "Account" as const, name: row.title, detail: `${row.region} · ${row.rank}`, price: `$${row.priceUsd.toFixed(2)}`, stock: String(row.stock ?? 1), paused: row.paused, draft: { id: row.id, mode: "account" as const, gameSlug: row.gameSlug, title: row.title, description: row.description, rank: row.rank, region: row.region, platform: row.platform, server: row.server, highlights: row.highlights, skins: row.skins, agents: row.agents, screenshots: row.screenshots, stock: row.stock, priceUsd: row.priceUsd, deliveryMode: row.deliveryMode, deliveryEta: row.deliveryEta, privateNote: row.privateNote, deliveryMethod: row.deliveryMethod } })),
    ...boosts.map((row) => ({ id: row.id, kind: "Boosting" as const, name: row.title, detail: `${row.server} · ${row.service}`, price: `$${row.priceUsd.toFixed(2)}`, stock: "1", paused: row.paused, draft: { id: row.id, mode: "boost" as const, gameSlug: row.gameSlug, title: row.title, description: row.description, server: row.server, service: row.service, priceUsd: row.priceUsd, currentRank: row.currentRank, targetRank: row.targetRank, eta: row.eta } })),
    ...sessions.map((row) => ({ id: row.id, kind: "Coaching" as const, name: row.title, detail: gameName(row.gameSlug), price: `$${row.priceUsd.toFixed(2)}`, stock: "1", paused: row.paused, draft: { id: row.id, mode: "session" as const, gameSlug: row.gameSlug, title: row.title, description: row.description, priceUsd: row.priceUsd, region: row.region, language: row.language, rank: row.rank, availability: row.availability } })),
  ].filter((row) => {
    if (tab === "currency") return row.kind === "Currency";
    if (tab === "accounts") return row.kind === "Account";
    if (tab === "boosting") return row.kind === "Boosting";
    if (tab === "coaching") return row.kind === "Coaching";
    if (filter === "Active") return !row.paused;
    if (filter === "Paused") return row.paused;
    if (filter === "Currency") return row.kind === "Currency";
    if (filter === "Accounts") return row.kind === "Account";
    if (filter === "Boosting") return row.kind === "Boosting";
    if (filter === "Coaching") return row.kind === "Coaching";
    return true;
  });
  const kindKey = (kind: string) => kind === "Currency" ? "currency" : kind === "Boosting" ? "boost" : kind === "Coaching" ? "session" : "account";
  return (
    <section className="mt-6">
      <h1 className="text-4xl font-extrabold text-white">My listings</h1>
      {tab === "overall" ? (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {filters.map((item) => <button key={item} type="button" onClick={() => setFilter(item)} className={`h-9 shrink-0 rounded-full px-3 text-sm font-semibold ${filter === item ? "bg-[#22d3ee] text-[#041316]" : "bg-[#171a21] text-white"}`}>{item}</button>)}
        </div>
      ) : null}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-[#8b98a5]"><tr><th className="px-3 py-3">Listing</th><th>Type</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td className="px-3 py-4 text-[#c5ced6]" colSpan={6}>No listings yet.</td></tr> : null}
            {rows.map((row) => (
              <tr key={`${row.kind}-${row.id}`} className="border-t border-white/10 text-white">
                <td className="px-3 py-3">{row.name}<span className="block text-xs text-[#8b98a5]">{row.detail}</span></td>
                <td><span className="rounded-full bg-[#134e4a] px-2 py-1 text-xs font-bold text-[#22d3ee]">{row.kind}</span></td>
                <td>{row.price}</td>
                <td>{row.stock}</td>
                <td className={row.paused ? "text-[#8b98a5]" : "text-emerald-300"}>{row.paused ? "Paused" : "Active"}</td>
                <td className="space-x-3 whitespace-nowrap">
                  <button type="button" onClick={() => onEdit(row.draft)} className="text-[#22d3ee]">Edit</button>
                  <button type="button" onClick={() => pause(kindKey(row.kind), row.id, !row.paused)} className="text-[#22d3ee]">{row.paused ? "Resume" : "Pause"}</button>
                  <button type="button" onClick={() => remove(kindKey(row.kind), row.id)} className="text-amber-200">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Orders({ currencyOrders, accountOrders, boostOrders, coachOrders, onChange }: { currencyOrders: CurrencyOrder[]; accountOrders: CurrencyOrder[]; boostOrders: CurrencyOrder[]; coachOrders: CoachOrder[]; onChange: () => void }) {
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
        {["All", "To deliver", "Delivering", "Completed", "Disputed"].map((item) => <button key={item} type="button" onClick={() => setFilter(item)} className={`h-9 shrink-0 rounded-full px-3 text-sm font-semibold ${filter === item ? "bg-[#22d3ee] text-[#041316]" : "bg-[#171a21] text-white"}`}>{item}</button>)}
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[680px] text-left text-sm text-white">
          <thead className="text-[#8b98a5]"><tr><th className="px-3 py-3">Order</th><th>Item</th><th>Sale</th><th>You receive</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td className="px-3 py-4 text-[#c5ced6]" colSpan={6}>No sold orders yet.</td></tr> : null}
            {rows.map((order) => (
              <tr key={order.id} className="border-t border-white/10">
                <td className="px-3 py-3 text-[#22d3ee]">{order.orderId}</td>
                <td>{order.item}<span className="block text-xs text-[#8b98a5]">{order.detail}</span></td>
                <td><Price usd={order.totalUsd} /></td>
                <td>{order.netUsd != null ? <Price usd={order.netUsd} /> : "—"}</td>
                <td>{label(order.status)}</td>
                <td>{order.status === "held" || order.status === "paid" ? <button type="button" onClick={() => sent(order.kind, order.id)} className="h-9 rounded-lg bg-[#22d3ee] px-3 text-sm font-bold text-[#041316]">Mark sent</button> : null}</td>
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
      <div className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
        <p className="font-bold text-white">{ready ? "Stripe payouts are enabled." : "Connect Stripe to receive orders."}</p>
        <p className="mt-1 text-sm text-[#c5ced6]">{ready ? "Open your Stripe Express dashboard to see bank payouts." : "Buyers can pay you only after charges and payouts are both enabled. If Stripe is not connected on this site yet, setup stays closed."}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void start("onboard")} className="h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">Set up payouts</button>
          {ready ? <button type="button" onClick={() => void start("dashboard")} className="h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Stripe dashboard</button> : null}
        </div>
        {message ? <p className="mt-2 text-sm text-amber-300">{message}</p> : null}
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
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
        <Stat label="Available" value={<Price usd={available} />} note={seller?.nextPayout ?? coach?.nextPayout ?? paidNote} />
      </div>
      <p className="mt-3">{seller?.reason ?? coach?.reason ?? holdNote}</p>
      <PayoutSetup orders={orders} />
    </section>
  );
}
