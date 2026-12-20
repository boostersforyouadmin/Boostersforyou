"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { AccountShell } from "@/components/account-shell";
import { OrderActions } from "@/components/order-actions";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { formatOrderWhen, type AccountOrder, type OrderStatus } from "@/lib/orders";

function subscribeOrders() {
  return () => {};
}

function readOrdersSnapshot() {
  return localStorage.getItem("bfy-orders") ?? "";
}

function emptyOrdersSnapshot() {
  return "";
}

function parseStoredOrders(raw: string): AccountOrder[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as AccountOrder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const statuses: Array<{ value: "all" | OrderStatus; label: string }> = [
  { value: "all", label: "Any status" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

export function OrdersBoard() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading orders…</p>}>
      <OrdersBoardInner />
    </Suspense>
  );
}

function OrdersBoardInner() {
  const params = useSearchParams();
  const selectedId = params.get("order");
  const stored = useSyncExternalStore(subscribeOrders, readOrdersSnapshot, emptyOrdersSnapshot);
  const checkoutOrders = useMemo(() => parseStoredOrders(stored), [stored]);
  const [game, setGame] = useState("all");
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [sort, setSort] = useState("newest");

  const source = checkoutOrders;
  const games = [...new Set(source.map((order) => order.gameName))];

  const visible = useMemo(() => {
    const filtered = source.filter((order) => {
      const gameOk = game === "all" || order.gameName === game;
      const statusOk = status === "all" || order.status === status;
      return gameOk && statusOk;
    });
    return filtered.sort((a, b) => {
      if (sort === "price") return b.exampleAud - a.exampleAud;
      const delta = new Date(a.placedAt).getTime() - new Date(b.placedAt).getTime();
      return sort === "oldest" ? delta : -delta;
    });
  }, [source, game, status, sort]);

  const selected = selectedId ? source.filter((order) => order.id === selectedId || order.orderId === selectedId) : [];

  if (selectedId) {
    return (
      <AccountShell>
        {selected.length > 1 ? (
          <OrderGroup orderId={selectedId} orders={selected} />
        ) : selected.length === 1 ? (
          <OrderDetail order={selected[0]} />
        ) : (
          <p className="text-sm text-muted-foreground">That order was not found.</p>
        )}
      </AccountShell>
    );
  }

  return (
    <AccountShell>
      <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">
        Your orders
      </p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white">My orders</h1>
      <LiveOrders />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <select
          aria-label="Filter by game"
          value={game}
          onChange={(event) => setGame(event.target.value)}
          className="h-12 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm"
        >
          <option value="all">Any game</option>
          {games.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => setStatus(event.target.value as "all" | OrderStatus)}
          className="h-12 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm"
        >
          {statuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-[#c5ced6]">
          {visible.length} order{visible.length === 1 ? "" : "s"}
        </p>
        <select
          aria-label="Sort orders"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          className="h-10 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="price">Price</option>
        </select>
      </div>
      <ul className="mt-4 space-y-3">
        {visible.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </ul>
      {visible.length === 0 ? <p className="mt-6 text-sm text-muted-foreground">No orders match those filters.</p> : null}
    </AccountShell>
  );
}

function LiveOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Array<{ id: string; orderId: string; kind: "accounts" | "boosting" | "coaching"; title: string; gameName: string; status: string; totalUsd: number; buyerEmail: string; privateNote?: string; href: string }>>([]);

  function load() {
    if (!user) return;
    void fetch("/api/marketplace?view=buyer").then((response) => response.json()).then((body) => setOrders(body.orders ?? []));
  }

  useEffect(() => {
    load();
  }, [user]);

  if (!user) return null;
  return (
    <section className="mt-4">
      <h2 className="text-lg font-extrabold text-white">Account, boosting, and coaching</h2>
      {orders.length === 0 ? <p className="mt-2 text-sm text-[#c5ced6]">No paid orders yet.</p> : null}
      <ul className="mt-3 space-y-3">
        {orders.map((order) => (
          <li key={order.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#c4b5fd] uppercase">{order.kind}</p>
                <Link href={order.href} className="mt-1 block font-bold text-white">{order.title}</Link>
                <p className="text-sm text-[#c5ced6]">{order.gameName} · {order.orderId} · {order.status}</p>
              </div>
              <Price usd={order.totalUsd} />
            </div>
            {order.privateNote ? <p className="mt-3 whitespace-pre-wrap rounded-xl bg-[#0b0d14] px-3 py-2 text-sm text-[#f8fafc]">{order.privateNote}</p> : null}
            <OrderActions kind={order.kind} order={order} onDone={load} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function OrderGroup({ orderId, orders }: { orderId: string; orders: AccountOrder[] }) {
  const total = orders.reduce((sum, order) => sum + order.exampleAud, 0);
  return (
    <>
      <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Saved in this browser</p>
      <h1 className="mt-1 text-3xl font-extrabold text-white">Order {orderId}</h1>
      <ul className="mt-4 space-y-3">
        {orders.map((order) => (
          <li key={order.id} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <p className="font-bold text-white">{order.serviceName}</p>
            <p className="text-sm text-[#c5ced6]">{order.gameName}</p>
            <p className="mt-2 text-sm text-white">{order.summary}</p>
            <p className="mt-1 text-sm text-[#c5ced6]"><Price aud={order.exampleAud} />{(order.tipAud ?? 0) > 0 ? <> · tip <Price aud={order.tipAud ?? 0} /></> : null}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 font-bold text-white">Total <Price aud={total} /></p>
      <Link href="/account/orders" className="mt-6 inline-flex text-sm font-semibold text-[#c4b5fd]">
        Back to orders
      </Link>
    </>
  );
}

function OrderDetail({ order }: { order: AccountOrder }) {
  return (
    <>
      <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">
        {order.source === "example" ? "Example order" : "Saved in this browser"}
      </p>
      <h1 className="mt-1 text-3xl font-extrabold text-white">{order.orderId ?? order.serviceName}</h1>
      {order.orderId ? <p className="mt-2 font-semibold text-white">{order.serviceName}</p> : null}
      <p className="mt-2 text-[#c5ced6]">{order.gameName}</p>
      <p className="mt-4 text-sm leading-6 text-white">{order.summary}</p>
      <p className="mt-2 text-sm text-[#c5ced6]">
        {order.status === "completed" ? "Completed" : "In progress"} · {formatOrderWhen(order.placedAt)} · <Price aud={order.exampleAud} />
      </p>
      <p className="mt-2 text-sm text-[#c5ced6]">
        {order.region} · {order.queue}
      </p>
      <Link href="/account/orders" className="mt-6 inline-flex text-sm font-semibold text-[#c4b5fd]">
        Back to orders
      </Link>
    </>
  );
}

function OrderCard({ order }: { order: AccountOrder }) {
  const cart = useCart();
  const router = useRouter();
  const completed = order.status === "completed";

  function reorder() {
    cart.addItem({
      gameSlug: order.gameSlug,
      gameName: order.gameName,
      serviceSlug: order.serviceSlug,
      serviceName: order.serviceName,
      summary: order.summary,
      region: order.region,
      queue: order.queue,
      addons: order.addons,
      exampleAud: order.exampleAud,
      current: order.current,
      desired: order.desired,
      amount: order.amount,
    });
    router.push("/cart");
  }

  return (
    <li className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-3 sm:p-4">
      <div className="flex gap-3">
        <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-[#0b0d14]">
          <Image src={order.image} alt="" fill sizes="64px" className="object-cover" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-bold text-white">{order.serviceName}</p>
              <p className="text-sm text-[#c5ced6]">{order.gameName}</p>
            </div>
            <p className="shrink-0 text-sm font-bold text-white"><Price aud={order.exampleAud} /></p>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className={`inline-flex items-center gap-2 text-sm font-semibold ${completed ? "text-emerald-400" : "text-[#c4b5fd]"}`}>
            <span className={`size-2 rounded-full ${completed ? "bg-emerald-400" : "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)]"}`} />
            {completed ? "Completed" : "In progress"}
          </p>
          <p className="mt-1 text-xs text-[#8b98a5] sm:ml-4 sm:mt-0 sm:inline">{formatOrderWhen(order.placedAt)}</p>
        </div>
        {completed ? (
          <button type="button" onClick={reorder} className="h-10 shrink-0 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
            Reorder
          </button>
        ) : (
          <Link
            href={`/account/orders?order=${order.id}`}
            className="inline-flex h-10 shrink-0 items-center rounded-xl border border-[#c4b5fd] px-4 text-sm font-bold text-[#c4b5fd]"
          >
            View order
          </Link>
        )}
      </div>
    </li>
  );
}
