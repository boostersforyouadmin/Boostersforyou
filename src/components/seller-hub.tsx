"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { games as siteGames, ladders } from "@/lib/catalog";
import { coachingGames } from "@/lib/coaching";
import { listCurrency, type CurrencyListing } from "@/lib/currency-market";
import { PAYOUT, keepPercent } from "@/lib/marketplace-config";
import type { PayoutBalance } from "@/lib/payouts";
import { realArt } from "@/lib/real-art";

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
  rank: string;
  region: string;
  priceUsd: number;
  skins: string;
  agents: string;
  deliveryMethod: string;
  paused: boolean;
};

type CoachRow = { id: string; gameSlug: string; title: string; priceUsd: number; paused: boolean };
type BoostRow = { id: string; gameSlug: string; title: string; server: string; service: string; priceUsd: number; paused: boolean };

type CurrencyOrder = {
  id: string;
  orderId: string;
  gameName: string;
  currency: string;
  server: string;
  amount: number;
  deliveryMethod: string;
  totalUsd: number;
  netUsd?: number;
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
};

type CoachData = {
  application: { status: string } | null;
  balance?: PayoutBalance;
  listings: CoachRow[];
  orders: Array<CoachOrder & { sellerEmail?: string; status: string }>;
};

const rankKey: Record<string, keyof typeof ladders> = {
  valorant: "valorant",
  "league-of-legends": "lol",
  "dota-2": "dota",
  "apex-legends": "apex",
  "call-of-duty": "cod",
  "overwatch-2": "ow2",
  "marvel-rivals": "rivals",
  "counter-strike-2": "premier",
};

function ranksFor(slug: string) {
  const key = rankKey[slug];
  return (key && ladders[key]) || ["Unranked", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master"];
}

function artFor(slug: string, fallback?: string) {
  return realArt(slug).hero?.path ?? fallback ?? "/art/real/valorant-hero.jpg";
}

export function SellerHub() {
  const { user, ready } = useAuth();
  const [view, setView] = useState<View>("overview");
  const [tab, setTab] = useState<Tab>("overall");
  const [seller, setSeller] = useState<SellerData | null>(null);
  const [coach, setCoach] = useState<CoachData | null>(null);
  const [creating, setCreating] = useState<null | "currency" | "account" | "session" | "boost">(null);
  const [error, setError] = useState("");

  async function load(email: string) {
    const headers = { "x-bfy-email": email };
    const [sellerResponse, coachResponse] = await Promise.all([
      fetch("/api/marketplace?view=seller", { headers }),
      fetch("/api/coaching?view=seller", { headers }),
    ]);
    setSeller(await sellerResponse.json());
    setCoach(await coachResponse.json());
  }

  useEffect(() => {
    if (user) void load(user.email);
  }, [user]);

  const currencyGames = listCurrency();
  const accounts = seller?.accountListings ?? [];
  const currencies = seller?.listings ?? [];
  const sessions = coach?.listings ?? [];
  const currencyOrders = seller?.orders ?? [];
  const coachOrders = (coach?.orders ?? []).filter((order) => order.sellerEmail === user?.email);
  const toDeliver = [...currencyOrders, ...coachOrders].filter((order) => order.status === "held");
  const approved = seller?.application?.status === "approved" || coach?.application?.status === "approved";

  if (!ready) return <p className="px-4 py-16 text-sm text-[#c5ced6]">Loading…</p>;
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-3xl font-extrabold text-white">Seller desk</h1>
        <p className="mt-3 text-sm text-[#c5ced6]">Create a seller account to post listings. No application, and no waiting for approval.</p>
        <Link href="/seller/signup" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">Create a seller account</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_1fr]">
      <aside>
        <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">SELLER</p>
        <p className="mt-1 text-lg font-extrabold text-white">Seller desk</p>
        <p className="text-xs text-[#8b98a5]">Approved currency, accounts, coaching</p>
        <nav className="mt-4 flex gap-2 overflow-x-auto lg:flex-col">
          <NavButton current={view} id="overview" onClick={setView}>Overview</NavButton>
          <NavButton current={view} id="listings" onClick={setView}>My listings</NavButton>
          <NavButton current={view} id="orders" onClick={setView} badge={toDeliver.length}>Sold orders</NavButton>
          <NavButton current={view} id="payouts" onClick={setView}>Payouts</NavButton>
          <NavButton current={view} id="messages" onClick={setView}>Messages</NavButton>
        </nav>
      </aside>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs tab={tab} onChange={setTab} />
          {view !== "orders" && view !== "payouts" && view !== "messages" ? (
            <button
              type="button"
              onClick={() => setCreating(tab === "accounts" ? "account" : tab === "coaching" ? "session" : tab === "boosting" ? "boost" : "currency")}
              className="h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]"
            >
              {tab === "coaching" ? "Create session" : "Create listing"}
            </button>
          ) : null}
        </div>
        {!approved ? <p className="mt-4 text-sm text-[#c5ced6]">This account is not a seller yet. <Link href="/seller/signup" className="font-bold text-[#22d3ee]">Create a seller account</Link>.</p> : null}
        {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}
        {creating && user ? (
          <CreatePanel
            mode={creating}
            email={user.email}
            games={currencyGames}
            onClose={() => setCreating(null)}
            onSaved={async () => { setCreating(null); await load(user.email); setView("listings"); }}
            onError={setError}
          />
        ) : null}
        {view === "overview" && tab === "overall" ? <Overall seller={seller} accounts={accounts} currencies={currencies} sessions={sessions} currencyOrders={currencyOrders} coachOrders={coachOrders} /> : null}
        {view === "overview" && tab === "currency" ? <TypeOverview title="Currency" blurb="Only your currency sales." active={currencies.filter((row) => !row.paused).length} paused={currencies.filter((row) => row.paused).length} deliver={currencyOrders.filter((order) => order.status === "held").length} balance={seller?.balance} /> : null}
        {view === "overview" && tab === "accounts" ? <TypeOverview title="Accounts" blurb="Only your account sales." active={accounts.filter((row) => !row.paused).length} paused={accounts.filter((row) => row.paused).length} deliver={0} balance={seller?.balance} /> : null}
        {view === "overview" && tab === "coaching" ? <CoachOverview sessions={sessions} orders={coachOrders} balance={coach?.balance} /> : null}
        {view === "listings" ? (
          <Listings
            tab={tab}
            currencies={currencies}
            accounts={accounts}
            sessions={sessions}
            boosts={seller?.boostListings ?? []}
            games={currencyGames}
            email={user.email}
            onChange={() => load(user.email)}
          />
        ) : null}
        {view === "orders" ? <Orders email={user.email} currencyOrders={currencyOrders} coachOrders={coachOrders} onChange={() => load(user.email)} /> : null}
        {view === "payouts" ? <Payouts seller={seller?.balance} coach={coach?.balance} top={seller?.stats.topRanked} email={user.email} /> : null}
        {view === "messages" ? <p className="mt-8 text-sm text-[#c5ced6]">No messages yet.</p> : null}
      </div>
    </div>
  );
}

function NavButton({ current, id, onClick, badge, children }: { current: View; id: View; onClick: (id: View) => void; badge?: number; children: string }) {
  const on = current === id;
  return (
    <button type="button" onClick={() => onClick(id)} className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold ${on ? "bg-[#134e4a] text-white" : "text-[#c5ced6]"}`}>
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

function Overall({ seller, accounts, currencies, sessions, currencyOrders, coachOrders }: { seller: SellerData | null; accounts: AccountRow[]; currencies: CurrencyRow[]; sessions: CoachRow[]; currencyOrders: CurrencyOrder[]; coachOrders: CoachOrder[] }) {
  const active = currencies.filter((row) => !row.paused).length + accounts.filter((row) => !row.paused).length + sessions.filter((row) => !row.paused).length;
  const deliver = [...currencyOrders, ...coachOrders].filter((order) => order.status === "held").length;
  const pending = (seller?.balance?.pendingUsd ?? 0) + (0);
  const available = seller?.balance?.availableUsd ?? 0;
  const coachPending = 0;
  return (
    <section className="mt-6">
      <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">SELLER</p>
      <h1 className="mt-1 text-4xl font-extrabold text-white">Overall</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">Everything you sell, across currency, accounts and coaching.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active listings" value={String(active)} note="Across all three" />
        <Stat label="Orders to deliver" value={String(deliver)} note="Paid, waiting on you" />
        <Stat label="Pending" value={<Price usd={pending + coachPending} />} note="Clears 7 days after completion" />
        <Stat label="Available" value={<Price usd={available} />} note="Next payout Monday" />
      </div>
      <TypeTable currencies={currencies} accounts={accounts} sessions={sessions} currencyOrders={currencyOrders} coachOrders={coachOrders} seller={seller} />
    </section>
  );
}

function TypeTable({ currencies, accounts, sessions, currencyOrders, coachOrders, seller }: { currencies: CurrencyRow[]; accounts: AccountRow[]; sessions: CoachRow[]; currencyOrders: CurrencyOrder[]; coachOrders: CoachOrder[]; seller: SellerData | null }) {
  const rows = [
    ["Currency", currencies.filter((row) => !row.paused).length, currencyOrders.filter((order) => order.status === "held").length, seller?.balance?.pendingUsd ?? 0, seller?.balance?.availableUsd ?? 0, `${keepPercent(seller?.stats.topRanked ? PAYOUT.seller.topKeep : PAYOUT.seller.keep)}%`],
    ["Accounts", accounts.filter((row) => !row.paused).length, 0, 0, 0, `${keepPercent(seller?.stats.topRanked ? PAYOUT.seller.topKeep : PAYOUT.seller.keep)}%`],
    ["Coaching", sessions.filter((row) => !row.paused).length, coachOrders.filter((order) => order.status === "held").length, 0, 0, `${keepPercent(seller?.stats.topRanked ? PAYOUT.seller.topKeep : PAYOUT.seller.keep)}%`],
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

function TypeOverview({ title, blurb, active, paused, deliver, balance }: { title: string; blurb: string; active: number; paused: number; deliver: number; balance?: PayoutBalance }) {
  return (
    <section className="mt-6">
      <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">{title.toUpperCase()}</p>
      <h1 className="mt-1 text-4xl font-extrabold text-white">My listings</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{blurb}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active listings" value={String(active)} note={paused ? `${paused} paused` : "None paused"} />
        <Stat label="Orders to deliver" value={String(deliver)} note="Paid, waiting on you" />
        <Stat label="Pending" value={<Price usd={balance?.pendingUsd ?? 0} />} note="Clears 7 days after completion" />
        <Stat label="Available" value={<Price usd={balance?.availableUsd ?? 0} />} note="Next payout Monday" />
      </div>
    </section>
  );
}

function CoachOverview({ sessions, orders, balance }: { sessions: CoachRow[]; orders: CoachOrder[]; balance?: PayoutBalance }) {
  return (
    <section className="mt-6">
      <p className="text-xs font-bold tracking-[0.16em] text-[#22d3ee]">COACHING</p>
      <h1 className="mt-1 text-4xl font-extrabold text-white">My sessions</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">Only your coaching sessions. You set the price. The site fee is {100 - keepPercent(PAYOUT.seller.keep)}% per completed order, so you keep {keepPercent(PAYOUT.seller.keep)}%. After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating, the fee drops to {100 - keepPercent(PAYOUT.seller.topKeep)}%.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active sessions" value={String(sessions.filter((row) => !row.paused).length)} note="Listed for buyers" />
        <Stat label="Sessions booked" value={String(orders.filter((order) => order.status === "held").length)} note="Waiting to be delivered" />
        <Stat label="Pending" value={<Price usd={balance?.pendingUsd ?? 0} />} note="Clears 7 days after completion" />
        <Stat label="Available" value={<Price usd={balance?.availableUsd ?? 0} />} note="Next payout Monday" />
      </div>
    </section>
  );
}

function Listings({ tab, currencies, accounts, sessions, boosts, games, email, onChange }: { tab: Tab; currencies: CurrencyRow[]; accounts: AccountRow[]; sessions: CoachRow[]; boosts: BoostRow[]; games: CurrencyListing[]; email: string; onChange: () => void }) {
  const [filter, setFilter] = useState("All");
  const filters = ["All", "Active", "Paused", "Currency", "Accounts"];
  async function pause(kind: "currency" | "account" | "boost", id: string, paused: boolean) {
    await fetch("/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": email },
      body: JSON.stringify({ action: kind === "currency" ? "pause-listing" : kind === "boost" ? "pause-boost" : "pause-account", id, paused }),
    });
    onChange();
  }
  const rows = [
    ...currencies.map((row) => ({ id: row.id, kind: "Currency" as const, name: games.find((game) => game.slug === row.gameSlug)?.name ?? row.gameSlug, detail: `${row.server}${row.faction ? ` · ${row.faction}` : ""} · ${row.deliveryMethod}`, price: `${row.rateUsd} / ${games.find((game) => game.slug === row.gameSlug)?.perLabel ?? "unit"}`, stock: String(row.stock), paused: row.paused })),
    ...accounts.map((row) => ({ id: row.id, kind: "Account" as const, name: row.title, detail: `${row.region} · ${row.rank}`, price: `$${row.priceUsd.toFixed(2)}`, stock: "1", paused: row.paused })),
    ...boosts.map((row) => ({ id: row.id, kind: "Boosting" as const, name: row.title, detail: `${row.server} · ${row.service}`, price: `$${row.priceUsd.toFixed(2)}`, stock: "1", paused: row.paused })),
  ].filter((row) => {
    if (tab === "currency") return row.kind === "Currency";
    if (tab === "accounts") return row.kind === "Account";
    if (tab === "boosting") return row.kind === "Boosting";
    if (tab === "coaching") return false;
    if (filter === "Active") return !row.paused;
    if (filter === "Paused") return row.paused;
    if (filter === "Currency") return row.kind === "Currency";
    if (filter === "Accounts") return row.kind === "Account";
    return true;
  });
  return (
    <section className="mt-6">
      <h1 className="text-4xl font-extrabold text-white">{tab === "coaching" ? "My sessions" : "My listings"}</h1>
      {tab === "overall" ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {filters.map((item) => <button key={item} type="button" onClick={() => setFilter(item)} className={`h-9 rounded-full px-3 text-sm font-semibold ${filter === item ? "bg-[#22d3ee] text-[#041316]" : "bg-[#171a21] text-white"}`}>{item}</button>)}
        </div>
      ) : null}
      {tab === "coaching" ? (
        <ul className="mt-4 space-y-2 text-sm text-white">
          {sessions.length === 0 ? <li className="text-[#c5ced6]">No sessions yet.</li> : null}
          {sessions.map((row) => <li key={row.id} className="rounded-xl border border-white/10 px-3 py-3">{row.title} · {coachingGames.find((game) => game.slug === row.gameSlug)?.name} · <Price usd={row.priceUsd} /> / hour · {row.paused ? "Paused" : "Active"}</li>)}
        </ul>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="text-[#8b98a5]"><tr><th className="px-3 py-3">Listing</th><th>Type</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.length === 0 ? <tr><td className="px-3 py-4 text-[#c5ced6]" colSpan={6}>No listings yet.</td></tr> : null}
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-white/10 text-white">
                  <td className="px-3 py-3">{row.name}<span className="block text-xs text-[#8b98a5]">{row.detail}</span></td>
                  <td><span className={`rounded-full px-2 py-1 text-xs font-bold ${row.kind === "Account" ? "bg-amber-300/15 text-amber-200" : "bg-[#134e4a] text-[#22d3ee]"}`}>{row.kind}</span></td>
                  <td>{row.price}</td>
                  <td>{row.stock}</td>
                  <td className={row.paused ? "text-[#8b98a5]" : "text-emerald-300"}>{row.paused ? "Paused" : "Active"}</td>
                  <td><button type="button" onClick={() => pause(row.kind === "Currency" ? "currency" : row.kind === "Boosting" ? "boost" : "account", row.id, !row.paused)} className="text-[#22d3ee]">{row.paused ? "Resume" : "Pause"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Orders({ email, currencyOrders, coachOrders, onChange }: { email: string; currencyOrders: CurrencyOrder[]; coachOrders: CoachOrder[]; onChange: () => void }) {
  const [filter, setFilter] = useState("All");
  const rows = [
    ...currencyOrders.map((order) => ({ ...order, kind: "currency" as const, item: `${order.gameName} ${order.currency}`, detail: `${order.amount.toLocaleString()} · ${order.deliveryMethod}` })),
    ...coachOrders.map((order) => ({ ...order, kind: "coaching" as const, item: order.title || order.gameName, detail: "Coaching session" })),
  ].filter((order) => {
    if (filter === "To deliver") return order.status === "held" || order.status === "paid";
    if (filter === "Delivering") return order.status === "delivering" || order.status === "in_progress";
    if (filter === "Completed") return order.status === "delivered" || order.status === "released" || order.status === "completed";
    if (filter === "Disputed") return order.status === "disputed";
    return true;
  });
  async function sent(kind: "currency" | "coaching", id: string) {
    await fetch(kind === "currency" ? "/api/marketplace" : "/api/coaching", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": email },
      body: JSON.stringify({ action: "sent", id }),
    });
    onChange();
  }
  const label = (status: string) =>
    status === "held" || status === "paid" ? "To deliver" : status === "delivering" || status === "in_progress" ? "Delivering" : status === "disputed" ? "Disputed" : status === "refunded" ? "Refunded" : status === "pending_payment" ? "Awaiting payment" : "Completed";
  return (
    <section className="mt-6">
      <h1 className="text-4xl font-extrabold text-white">Sold orders</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">Deliver only after the order is paid. Mark it sent when the buyer has it.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {["All", "To deliver", "Delivering", "Completed", "Disputed"].map((item) => <button key={item} type="button" onClick={() => setFilter(item)} className={`h-9 rounded-full px-3 text-sm font-semibold ${filter === item ? "bg-[#22d3ee] text-[#041316]" : "bg-[#171a21] text-white"}`}>{item}</button>)}
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm text-white">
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

function PayoutSetup({ email }: { email: string }) {
  const [ready, setReady] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void fetch("/api/stripe/connect", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": email },
      body: JSON.stringify({ action: "status" }),
    })
      .then((response) => response.json())
      .then((body) => setReady(Boolean(body.connect?.ready)))
      .catch(() => setReady(false));
  }, [email]);

  async function start() {
    setMessage("");
    const response = await fetch("/api/stripe/connect", {
      method: "POST",
      headers: { "content-type": "application/json", "x-bfy-email": email },
      body: JSON.stringify({ action: "onboard" }),
    });
    const body = await response.json();
    if (!response.ok || !body.url) {
      setMessage(body.error ?? "Payments coming soon");
      return;
    }
    window.location.href = body.url;
  }

  return (
    <div className="mt-4 rounded-2xl border border-white/10 bg-[#171a21] p-4">
      <p className="font-bold text-white">{ready ? "Stripe payouts are enabled." : "Connect Stripe to receive orders."}</p>
      <p className="mt-1 text-sm text-[#c5ced6]">Buyers can pay you only after charges and payouts are both enabled.</p>
      <button type="button" onClick={() => void start()} className="mt-3 h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">
        Set up payouts
      </button>
      {message ? <p className="mt-2 text-sm text-amber-300">{message}</p> : null}
    </div>
  );
}

function Payouts({ seller, coach, top, email }: { seller?: PayoutBalance; coach?: PayoutBalance; top?: boolean; email: string }) {
  const pending = (seller?.pendingUsd ?? 0) + (coach?.pendingUsd ?? 0);
  const available = (seller?.availableUsd ?? 0) + (coach?.availableUsd ?? 0);
  return (
    <section className="mt-6 max-w-xl text-sm leading-6 text-[#c5ced6]">
      <h1 className="text-4xl font-extrabold text-white">Payouts</h1>
      <p className="mt-3">You set your own price. The site fee is {100 - keepPercent(PAYOUT.seller.keep)}% per completed order, so you keep {keepPercent(top ? PAYOUT.seller.topKeep : PAYOUT.seller.keep)}%{top ? " (top seller)" : ""}. After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating, the fee drops to {100 - keepPercent(PAYOUT.seller.topKeep)}%. Boosting, coaching, accounts, and currency use this fee. Tips are yours in full.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stat label="Pending" value={<Price usd={pending} />} note="Clears 7 days after completion" />
        <Stat label="Available" value={<Price usd={available} />} note={seller?.nextPayout ?? coach?.nextPayout ?? "Next payout Monday"} />
      </div>
      <p className="mt-3">{seller?.reason ?? "Withdrawals open after 5 completed orders and 7 days on the account. Payouts then run weekly."}</p>
      <PayoutSetup email={email} />
    </section>
  );
}

function CreatePanel({ mode, email, games, onClose, onSaved, onError }: { mode: "currency" | "account" | "session" | "boost"; email: string; games: CurrencyListing[]; onClose: () => void; onSaved: () => void; onError: (message: string) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(true);
  const [gameSlug, setGameSlug] = useState(mode === "boost" ? (siteGames.find((game) => game.slug === "league-of-legends")?.slug ?? siteGames[0]?.slug ?? "") : mode === "account" || mode === "session" ? coachingGames[0].slug : games[0]?.slug ?? "");
  const [server, setServer] = useState("");
  const [rate, setRate] = useState("");
  const [stock, setStock] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [delivery, setDelivery] = useState<string[]>([]);
  const [deliveryTime, setDeliveryTime] = useState("15 min");
  const [title, setTitle] = useState("");
  const [rank, setRank] = useState("");
  const [region, setRegion] = useState("NA");
  const [skins, setSkins] = useState("");
  const [agents, setAgents] = useState("");
  const [price, setPrice] = useState("");
  const [currentRank, setCurrentRank] = useState("");
  const [targetRank, setTargetRank] = useState("");
  const [serviceName, setServiceName] = useState("");
  const game = games.find((item) => item.slug === gameSlug) ?? games[0];
  const choices = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const source = mode === "boost"
      ? siteGames.map((item) => ({ slug: item.slug, name: item.name, detail: "Boosting", art: artFor(item.slug) }))
      : mode === "account" || mode === "session" ? coachingGames.map((item) => ({ slug: item.slug, name: item.name, detail: mode === "session" ? "Coaching" : "Account", art: item.art })) : games.map((item) => ({ slug: item.slug, name: item.name, detail: `${item.currency}`, art: artFor(item.slug, item.art) }));
    return source.filter((item) => !needle || item.name.toLowerCase().includes(needle));
  }, [query, mode, games]);
  const selected = choices.find((item) => item.slug === gameSlug) ?? choices[0];

  function toggleDelivery(method: string) {
    setDelivery((current) => current.includes(method) ? current.filter((item) => item !== method) : [...current, method]);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const headers = { "content-type": "application/json", "x-bfy-email": email };
    const response = await fetch(mode === "session" ? "/api/coaching" : "/api/marketplace", {
      method: "POST",
      headers,
      body: JSON.stringify(mode === "boost"
        ? { action: "save-boost", gameSlug, title, priceUsd: Number(price), server, currentRank, targetRank, service: serviceName }
        : mode === "session"
          ? { action: "save-listing", gameSlug, title, priceUsd: Number(price) }
          : mode === "account"
            ? { action: "save-account", gameSlug, title, rank, region, priceUsd: Number(price), skins, agents, deliveryMethod: delivery.join(", ") || "Account details" }
            : { action: "save-listing", gameSlug, server, faction: "", rateUsd: Number(rate), stock: Number(stock), minOrder: Number(minOrder), deliveryMethod: delivery.join(", "), deliveryTime }),
    });
    const body = await response.json();
    if (!response.ok) {
      onError(body.error ?? "Could not post the listing.");
      return;
    }
    onSaved();
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-3xl border border-white/10 bg-[#12151b] p-5">
      <h2 className="text-3xl font-extrabold text-white">Create {mode === "session" ? "session" : "listing"}</h2>
      <p className="mt-2 text-sm text-[#c5ced6]">{mode === "account" ? "Pick the game first, then add your own title and the account details." : mode === "session" ? "Pick the game, name the session, and set the hourly price." : "Pick the game first, then choose what you're selling."}</p>
      <label className="mt-4 block text-sm font-semibold text-white">1. Select game
        <button type="button" onClick={() => setOpen((value) => !value)} className="mt-2 flex w-full items-center gap-3 rounded-xl border border-[#22d3ee] bg-[#0f1115] px-3 py-2 text-left">
          {selected?.art ? <img src={selected.art} alt="" className="size-10 rounded-lg object-cover" /> : null}
          <span className="text-white">{selected?.name}<span className="block text-xs text-[#8b98a5]">{selected?.detail}</span></span>
        </button>
      </label>
      {open ? (
        <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-white/10 bg-[#0f1115] p-2">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games" className="mb-2 h-10 w-full rounded-lg border border-white/10 bg-[#171a21] px-3 text-sm text-white" />
          {choices.map((item) => (
            <button key={item.slug} type="button" onClick={() => { setGameSlug(item.slug); setOpen(false); setDelivery([]); setRank(ranksFor(item.slug)[0] ?? ""); }} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[#134e4a]">
              {item.art ? <img src={item.art} alt="" className="size-8 rounded object-cover" /> : null}
              <span className="text-sm text-white">{item.name}<span className="block text-xs text-[#8b98a5]">{item.detail}</span></span>
            </button>
          ))}
        </div>
      ) : null}
      {mode === "currency" && game ? (
        <>
          <p className="mt-4 text-sm font-semibold text-white">2. What are you selling?</p>
          <p className="mt-2 inline-flex rounded-full bg-[#134e4a] px-3 py-1 text-sm font-bold text-[#22d3ee]">{game.currency}</p>
          <p className="mt-2 text-xs text-[#8b98a5]">This list changes with the game. {game.name} sells {game.currency}.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-[#c5ced6]">Server / region
              <select value={server} onChange={(event) => setServer(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                <option value="">Choose</option>
                {game.servers.map((item) => <option key={item.id} value={item.label}>{item.label}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Price per {game.perLabel} (USD)
              <input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="text-sm text-[#c5ced6]">Stock
              <input value={stock} onChange={(event) => setStock(event.target.value)} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="text-sm text-[#c5ced6]">Minimum order
              <input value={minOrder} onChange={(event) => setMinOrder(event.target.value)} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
          </div>
          <p className="mt-4 text-sm font-semibold text-white">Delivery methods</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {game.delivery.map((method) => (
              <label key={method} className={`rounded-full px-3 py-2 text-sm font-semibold ${delivery.includes(method) ? "bg-[#134e4a] text-[#22d3ee]" : "bg-[#0f1115] text-white"}`}>
                <input type="checkbox" className="mr-2" checked={delivery.includes(method)} onChange={() => toggleDelivery(method)} />{method}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#8b98a5]">Tick every way you can deliver. If you tick more than one, the buyer chooses which one at checkout.</p>
          <label className="mt-3 block text-sm text-[#c5ced6]">Delivery time
            <input value={deliveryTime} onChange={(event) => setDeliveryTime(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
          </label>
        </>
      ) : null}
      {mode === "account" ? (
        <>
          <label className="mt-4 block text-sm text-[#c5ced6]">2. Listing title
            <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <p className="mt-1 text-xs text-[#8b98a5]">This is the title buyers see on your listing.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-[#c5ced6]">Rank
              <select value={rank} onChange={(event) => setRank(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Region
              <select value={region} onChange={(event) => setRegion(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {["NA", "EU", "OCE", "Asia"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Price (USD)
              <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="text-sm text-[#c5ced6]">Skins
              <input value={skins} onChange={(event) => setSkins(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
            </label>
            <label className="text-sm text-[#c5ced6]">Agents
              <input value={agents} onChange={(event) => setAgents(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
            </label>
          </div>
          <label className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#134e4a] px-3 py-2 text-sm font-semibold text-[#22d3ee]">
            <input type="checkbox" checked readOnly /> Account details
          </label>
        </>
      ) : null}
      {mode === "boost" ? (
        <>
          <label className="mt-4 block text-sm text-[#c5ced6]">2. Listing title
            <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-[#c5ced6]">Server / region
              <select value={server} onChange={(event) => setServer(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required>
                <option value="">Choose</option>
                {["NA", "EUW", "EUNE", "EU", "OCE", "Asia", "KR"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">What you offer
              <input value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Rank boost, placements, wins" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="text-sm text-[#c5ced6]">Current rank
              <select value={currentRank} onChange={(event) => setCurrentRank(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                <option value="">Optional</option>
                {ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Target rank
              <select value={targetRank} onChange={(event) => setTargetRank(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                <option value="">Optional</option>
                {ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Price (USD)
              <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
          </div>
        </>
      ) : null}
      {mode === "session" ? (
        <div className="mt-4 grid gap-3">
          <label className="text-sm text-[#c5ced6]">Session title
            <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <label className="text-sm text-[#c5ced6]">Price per hour (USD)
            <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
        </div>
      ) : null}
      <p className="mt-4 text-xs text-[#8b98a5]">You set the price. The site fee is {100 - keepPercent(PAYOUT.seller.keep)}% per completed order, so you keep {keepPercent(PAYOUT.seller.keep)}%. After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating, the fee drops to {100 - keepPercent(PAYOUT.seller.topKeep)}% and you keep {keepPercent(PAYOUT.seller.topKeep)}%. Posting this listing has no fee. Tips are yours in full.</p>
      <div className="mt-4 flex gap-2">
        <button type="submit" className="h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">Post {mode === "session" ? "session" : "listing"}</button>
        <button type="button" onClick={onClose} className="h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Cancel</button>
      </div>
    </form>
  );
}
