"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DiscordInvite } from "@/components/discord-invite";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { convertToUsd, formatMoney, unitsPerAud } from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";
import type { BuyerPaymentMethod, CheckoutQuote } from "@/lib/marketplace-config";
import { createOrderId, recordCheckoutOrders } from "@/lib/orders";

type ServerQuote = {
  quote: CheckoutQuote;
  lines: { label: string; usd: number }[];
};

const methods: { id: BuyerPaymentMethod; label: string }[] = [
  { id: "card", label: "Card" },
  { id: "amex", label: "Amex" },
  { id: "apple_pay", label: "Apple Pay" },
  { id: "google_pay", label: "Google Pay" },
];

const tipChoices = ["0", "2", "5", "10"] as const;

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clear, paymentMethod, setPaymentMethod, ready } = useCart();
  const { user, ready: authReady, signOut } = useAuth();
  const { currency } = useCurrency();
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [savedTotal, setSavedTotal] = useState(0);
  const [orderId, setOrderId] = useState("");
  const [error, setError] = useState("");
  const [tipMode, setTipMode] = useState<(typeof tipChoices)[number] | "custom">("0");
  const [customTip, setCustomTip] = useState("");
  const [live, setLive] = useState(false);
  const [serverQuote, setServerQuote] = useState<ServerQuote | null>(null);
  const [quoting, setQuoting] = useState(false);

  const tip = tipMode === "custom" ? customTip : tipMode;

  useEffect(() => {
    void fetch("/api/stripe/config")
      .then((response) => response.json())
      .then((body) => setLive(Boolean(body.payments)))
      .catch(() => setLive(false));
  }, []);

  useEffect(() => {
    if (!ready || !user) return;
    const priceRefs = items.map((item) => item.priceRef).filter((item) => item);
    if (items.length === 0 || priceRefs.length !== items.length) {
      setServerQuote(null);
      return;
    }
    const tipAmount = tip.trim() === "" ? 0 : Number(tip);
    const tipUsd = Number.isFinite(tipAmount) && tipAmount > 0 ? convertToUsd(tipAmount / unitsPerAud[currency], "AUD") : 0;
    let cancelled = false;
    setQuoting(true);
    void fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "cart",
        quoteOnly: true,
        items: priceRefs,
        tipUsd,
        method: paymentMethod,
      }),
    })
      .then(async (response) => {
        const body = await response.json();
        if (cancelled) return;
        if (!response.ok || !body.quote) {
          setServerQuote(null);
          setError(body.error ?? "Could not price this order.");
          return;
        }
        setError("");
        setServerQuote({ quote: body.quote, lines: body.lines ?? [] });
      })
      .catch(() => {
        if (!cancelled) {
          setServerQuote(null);
          setError("Could not price this order.");
        }
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ready, user, items, paymentMethod, tip, currency]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!user) {
      setError("Sign in or create an account to check out.");
      return;
    }
    if (items.length === 0) {
      setError("Add a service before checkout.");
      return;
    }
    const nextOrderId = createOrderId();
    const placed = items.map((item) => ({
      gameName: item.gameName,
      serviceName: item.serviceName,
      summary: item.summary,
      region: item.region,
      queue: item.queue,
      addons: item.addons,
      current: item.current,
      desired: item.desired,
      amount: item.amount,
      exampleAud: item.exampleAud,
      schedule: item.schedule,
    }));
    const tipAmount = tip.trim() === "" ? 0 : Number(tip);
    if (!Number.isFinite(tipAmount) || tipAmount < 0) {
      setError("Enter a tip of zero or more, or leave it blank.");
      return;
    }
    const tipAud = tipAmount / unitsPerAud[currency];
    const priceRefs = items.map((item) => item.priceRef).filter((item) => item);
    if (priceRefs.length !== items.length) {
      setError("Remove and add the cart items again so the price can be checked.");
      return;
    }
    if (!serverQuote) {
      setError("Wait for the order total to finish checking.");
      return;
    }
    setError("");
    if (live) {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "cart",
          buyerName: user.name,
          items: priceRefs,
          tipUsd: serverQuote.quote.tipUsd,
          method: paymentMethod,
        }),
      });
      const body = await response.json();
      if (!response.ok || !body.url) {
        setError(body.error ?? "Payments coming soon");
        return;
      }
      window.location.href = body.url;
      return;
    }
    setSavedTotal(serverQuote.quote.totalUsd);
    setOrderId(nextOrderId);
    recordCheckoutOrders(items, nextOrderId, tipAud);
    void fetch("/api/boosting", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        orderId: nextOrderId,
        gameName: items.length === 1 ? items[0].gameName : "Several games",
        summary: items.map((item) => `${item.gameName} ${item.serviceName}`).join(", "),
        priceUsd: serverQuote.quote.subtotalUsd,
        tipUsd: serverQuote.quote.tipUsd,
      }),
    }).catch(() => {
      // The local order is already saved. The desk picks it up when this post succeeds.
    });
    clear();
    setDone(true);
    void fetch("/api/orders/notify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderId: nextOrderId,
        customerName: user.name,
        customerEmail: user.email,
        items: placed,
        totalAud: subtotal + tipAud,
        totalUsd: serverQuote.quote.totalUsd,
        currency,
        note,
      }),
    }).catch(() => {
      // Checkout already finished. The server logs a missing webhook or a failed post.
    });
  }

  async function switchAccount() {
    await signOut();
    router.push("/sign-in?next=/checkout");
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Confirmation</p>
        <h1 className="mt-2 text-3xl font-extrabold">Order {orderId}</h1>
        <p className="mt-3 text-[#c5ced6]">
          {user?.name ? `${user.name}, your` : "Your"} total was <Price usd={savedTotal} />. Payment is taken on Stripe when checkout is enabled.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/account/orders?order=${orderId}`} className="btn-primary h-11 px-4 text-sm">
            View order
          </Link>
          <DiscordInvite />
        </div>
      </div>
    );
  }

  if (!authReady) return <p className="mx-auto max-w-5xl px-4 py-16 text-sm text-[#c5ced6]">Checking sign-in…</p>;

  if (!user) {
    return (
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-10 lg:grid-cols-[58fr_42fr]">
        <section className="glass-card p-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Checkout</p>
          <h1 className="mt-2 text-3xl font-extrabold text-[#f8fafc]">Sign in to buy</h1>
          <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
            You can browse and fill your cart without an account. Completing checkout needs a Boostersforyou account so the order, messages, and Buyer Protection stay on your account.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/sign-up?next=/checkout" className="btn-primary h-12 px-5 text-sm">
              Create account
            </Link>
            <Link href="/sign-in?next=/checkout" className="btn-secondary h-12 px-5 text-sm">
              Sign in
            </Link>
          </div>
        </section>
        <OrderSummary items={items} quote={null} quoting={false} />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-10 lg:grid-cols-[58fr_42fr] lg:items-start" noValidate>
      <section className="glass-card p-5 sm:p-6">
        <h1 className="text-3xl font-extrabold text-[#f8fafc]">Checkout</h1>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
          <p className="text-sm text-[#f8fafc]">
            Ordering as <span className="font-bold">{user.name}</span>
            <span className="text-[#c5ced6]"> · {user.email}</span>
          </p>
          <button type="button" onClick={() => void switchAccount()} className="text-sm font-bold text-[#c4b5fd]">
            Switch account
          </button>
        </div>
        {error ? <p className="mt-3 text-sm text-[#fb7185]">{error}</p> : null}

        <div className="mt-6">
          <p className="text-sm font-semibold text-[#f8fafc]">Payment method</p>
          {!live ? <p className="mt-1 text-xs text-[#c5ced6]">Payments coming soon. This checkout does not take a card yet.</p> : null}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {methods.map((method) => {
              const active = paymentMethod === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  className={`rounded-[20px] border px-4 py-3 text-left text-sm font-bold ${active ? "border-[#8b5cf6] bg-[rgba(139,92,246,0.14)] text-white ring-2 ring-[#8b5cf6]/70" : "border-white/10 bg-white/[0.04] text-[#c5ced6]"}`}
                >
                  {method.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-sm font-semibold text-[#f8fafc]">Tip the seller</p>
          <p className="mt-1 text-xs text-[#c5ced6]">100% of the tip goes to the seller. Tips have no fee.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {tipChoices.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setTipMode(amount)}
                className={`h-10 rounded-full px-4 text-sm font-bold ${tipMode === amount ? "border border-[rgba(139,92,246,0.45)] bg-[rgba(139,92,246,0.28)] text-white" : "border border-white/10 bg-white/[0.04] text-[#c5ced6]"}`}
              >
                {amount === "0" ? "No tip" : formatMoney(Number(amount), currency)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTipMode("custom")}
              className={`h-10 rounded-full px-4 text-sm font-bold ${tipMode === "custom" ? "border border-[rgba(139,92,246,0.45)] bg-[rgba(139,92,246,0.28)] text-white" : "border border-white/10 bg-white/[0.04] text-[#c5ced6]"}`}
            >
              Custom
            </button>
          </div>
          {tipMode === "custom" ? (
            <input
              value={customTip}
              onChange={(event) => setCustomTip(event.target.value)}
              inputMode="decimal"
              placeholder={`Tip in ${currency}`}
              className="glass-input mt-3 h-11 w-full max-w-xs px-4 text-sm outline-none"
            />
          ) : null}
        </div>

        <label className="mt-6 block text-sm font-semibold text-[#f8fafc]" htmlFor="order-note">
          Discord or in-game tag (optional)
          <input
            id="order-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Discord name or in-game character"
            className="glass-input mt-2 h-11 w-full px-4 text-sm font-normal outline-none placeholder:text-[#94a3b8]"
          />
        </label>
      </section>

      <aside className="lg:sticky lg:top-24">
        <OrderSummary items={items} quote={serverQuote} quoting={quoting} />
        <p className="mt-3 text-sm leading-6 text-[#c5ced6]">Boostersforyou holds payment until you confirm delivery.</p>
        <button type="submit" disabled={!live || quoting || !serverQuote || items.length === 0} className="btn-primary mt-4 h-12 w-full text-sm disabled:opacity-60">
          Pay now
        </button>
      </aside>
    </form>
  );
}

function OrderSummary({
  items,
  quote,
  quoting,
}: {
  items: { id: string; gameName: string; serviceName: string; summary: string; amount?: number; exampleAud: number }[];
  quote: ServerQuote | null;
  quoting: boolean;
}) {
  return (
    <div className="glass-card p-5">
      <h2 className="font-bold text-[#f8fafc]">Order summary</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-[#c5ced6]">No items yet.</p>
      ) : (
        <ul className="mt-3 space-y-3 text-sm text-[#f8fafc]">
          {items.map((item, index) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span>
                {quote?.lines[index]?.label ?? `${item.gameName} ${item.serviceName}`}
                <span className="block text-xs text-[#c5ced6]">{item.summary}</span>
                {item.amount ? <span className="block text-xs text-[#94a3b8]">Qty {item.amount}</span> : null}
              </span>
              <span>{quote?.lines[index] ? <Price usd={quote.lines[index].usd} /> : quoting ? "…" : <Price aud={item.exampleAud} />}</span>
            </li>
          ))}
        </ul>
      )}
      {quote ? (
        <div className="mt-4 space-y-2 text-sm text-[#c5ced6]">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <Price usd={quote.quote.subtotalUsd} />
          </div>
          <div className="flex justify-between">
            <span>Handling fee</span>
            <Price usd={quote.quote.handlingFeeUsd} />
          </div>
          <div className="flex justify-between">
            <span>Payment fee</span>
            <Price usd={quote.quote.paymentFeeUsd} />
          </div>
          <div className="flex justify-between">
            <span>Tip</span>
            <Price usd={quote.quote.tipUsd} />
          </div>
          <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-extrabold text-[#f8fafc]">
            <span>Total</span>
            <span className="text-[#c4b5fd]">
              <Price usd={quote.quote.totalUsd} />
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
