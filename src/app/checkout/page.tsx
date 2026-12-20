"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { CheckoutFees } from "@/components/checkout-fees";
import { DiscordInvite } from "@/components/discord-invite";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { convertToUsd, unitsPerAud } from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";
import type { CheckoutQuote } from "@/lib/marketplace-config";
import { createOrderId, recordCheckoutOrders } from "@/lib/orders";

type ServerQuote = {
  quote: CheckoutQuote;
  lines: { label: string; usd: number }[];
};

export default function CheckoutPage() {
  const { items, subtotal, clear, paymentMethod, setPaymentMethod, ready } = useCart();
  const { user } = useAuth();
  const { currency } = useCurrency();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [discord, setDiscord] = useState("");
  const [done, setDone] = useState(false);
  const [savedTotal, setSavedTotal] = useState(0);
  const [orderId, setOrderId] = useState("");
  const [error, setError] = useState("");
  const [tip, setTip] = useState("");
  const [live, setLive] = useState(false);
  const [serverQuote, setServerQuote] = useState<ServerQuote | null>(null);
  const [quoting, setQuoting] = useState(false);

  useEffect(() => {
    if (user?.name) setName((current) => current || user.name);
    if (user?.email) setEmail((current) => current || user.email);
  }, [user]);

  useEffect(() => {
    void fetch("/api/stripe/config")
      .then((response) => response.json())
      .then((body) => setLive(Boolean(body.payments)))
      .catch(() => setLive(false));
  }, []);

  useEffect(() => {
    if (!ready) return;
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
  }, [ready, items, paymentMethod, tip, currency]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (items.length === 0) {
      setError("Add a service before checkout.");
      return;
    }
    if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter your name and a valid email.");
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
          buyerName: name.trim(),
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
        customerName: name.trim(),
        customerEmail: email.trim(),
        items: placed,
        totalAud: subtotal + tipAud,
        totalUsd: serverQuote.quote.totalUsd,
        currency,
      }),
    }).catch(() => {
      // Checkout already finished. The server logs a missing webhook or a failed post.
    });
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Confirmation</p>
        <h1 className="mt-2 text-3xl font-extrabold">Order {orderId}</h1>
        <p className="mt-3 text-muted-foreground">
          {name ? `${name}, your` : "Your"} total was <Price usd={savedTotal} />. Payment is taken on Stripe when checkout is enabled.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/account/orders?order=${orderId}`} className="inline-flex h-11 items-center rounded-xl bg-[#22d3ee] px-4 text-sm font-semibold text-[#041316]">
            View order
          </Link>
          <DiscordInvite />
        </div>
      </div>
    );
  }

  return (
    <div className="site-shell grid gap-6 py-8 lg:grid-cols-[1.1fr_0.9fr]">
      <form onSubmit={submit} className="rounded-3xl border border-white/10 bg-[#171a21] p-5 shadow-sm" noValidate>
        {live ? null : <p className="rounded-2xl border border-amber-400/30 bg-[#1c212c] px-3 py-2 text-sm text-[#f4f7f8]">Payments coming soon. This form does not take a card.</p>}
        <h1 className="mt-4 text-2xl font-extrabold text-[#f4f7f8]">Checkout</h1>
        {error ? <p className="mt-3 text-sm text-[#fb7185]">{error}</p> : null}
        <label className="mt-4 block text-sm font-medium text-[#f4f7f8]" htmlFor="name">Name</label>
        <input id="name" value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-[#f4f7f8]" />
        <label className="mt-4 block text-sm font-medium text-[#f4f7f8]" htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-[#f4f7f8]" />
        <label className="mt-4 block text-sm font-medium text-[#f4f7f8]" htmlFor="tip">Optional tip ({currency})</label>
        <input id="tip" value={tip} onChange={(event) => setTip(event.target.value)} inputMode="decimal" placeholder="0" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-[#f4f7f8]" />
        <label className="mt-4 block text-sm font-medium text-[#f4f7f8]" htmlFor="discord">Discord</label>
        <input id="discord" value={discord} onChange={(event) => setDiscord(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-[#f4f7f8]" placeholder="Optional" />
        <p className="mt-4 text-sm leading-6 text-[#c5ced6]">Buyer Protection: Boostersforyou holds payment until you confirm delivery.</p>
        <button type="submit" disabled={!live || quoting || !serverQuote} className="mt-6 h-12 w-full rounded-2xl bg-[#22d3ee] text-sm font-semibold text-[#041316] disabled:opacity-60">
          {live ? "Pay now" : "Payments coming soon"}
        </button>
      </form>
      <aside className="rounded-3xl border border-white/10 bg-[#171a21] p-5 shadow-sm">
        <h2 className="font-bold text-[#f4f7f8]">Order summary</h2>
        {items.length === 0 ? (
          <p className="mt-3 text-sm text-[#c5ced6]">No items yet.</p>
        ) : (
          <ul className="mt-3 space-y-3 text-sm text-[#f4f7f8]">
            {(serverQuote?.lines.length ? serverQuote.lines : items.map((item) => ({ label: `${item.gameName} ${item.serviceName}`, usd: 0 }))).map((line, index) => (
              <li key={`${line.label}-${index}`} className="flex justify-between gap-3">
                <span>
                  {line.label}
                  {items[index]?.summary ? <span className="block text-xs text-[#c5ced6]">{items[index].summary}</span> : null}
                  {items[index]?.amount ? <span className="block text-xs text-[#94a3b8]">Qty {items[index].amount}</span> : null}
                </span>
                <span>{line.usd > 0 ? <Price usd={line.usd} /> : quoting ? "…" : <Price aud={items[index]?.exampleAud ?? 0} />}</span>
              </li>
            ))}
          </ul>
        )}
        {serverQuote ? (
          <div className="mt-4 space-y-3 text-sm text-[#c5ced6]">
            <div>
              <p className="font-semibold text-[#f4f7f8]">Payment method</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {(["card", "amex", "apple_pay", "google_pay"] as const).map((id) => (
                  <label key={id} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 ${paymentMethod === id ? "border-[#22d3ee] bg-[#1c212c] text-[#f4f7f8]" : "border-white/10 text-[#c5ced6]"}`}>
                    <input type="radio" name="payment-method" checked={paymentMethod === id} onChange={() => setPaymentMethod(id)} />
                    {id === "card" ? "Card (Visa/Mastercard)" : id === "amex" ? "Amex" : id === "apple_pay" ? "Apple Pay" : "Google Pay"}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-between">
              <span>Subtotal</span>
              <Price usd={serverQuote.quote.subtotalUsd} />
            </div>
            <div className="flex justify-between">
              <span>Handling fee</span>
              <Price usd={serverQuote.quote.handlingFeeUsd} />
            </div>
            <div className="flex justify-between">
              <span>Payment fee</span>
              <Price usd={serverQuote.quote.paymentFeeUsd} />
            </div>
            {serverQuote.quote.tipUsd > 0 ? (
              <div className="flex justify-between">
                <span>Tip</span>
                <Price usd={serverQuote.quote.tipUsd} />
              </div>
            ) : null}
            <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-extrabold text-[#f4f7f8]">
              <span>Total</span>
              <span className="text-[#22d3ee]"><Price usd={serverQuote.quote.totalUsd} /></span>
            </div>
          </div>
        ) : (
          <CheckoutFees
            subtotalAud={subtotal}
            tipAud={Number(tip) > 0 ? Number(tip) / unitsPerAud[currency] : 0}
            method={paymentMethod}
            onMethod={setPaymentMethod}
          />
        )}
        <p className="mt-2 text-xs text-[#94a3b8]">Totals are checked on the server from the listing IDs. Seller earnings use the subtotal only. A tip has no fee.</p>
      </aside>
    </div>
  );
}
