"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { CheckoutFees } from "@/components/checkout-fees";
import { DiscordInvite } from "@/components/discord-invite";
import { Price } from "@/components/price";
import { useCart } from "@/lib/cart";
import { convertToUsd, unitsPerAud } from "@/lib/currency";
import { checkoutTotalUsd } from "@/lib/marketplace-config";
import { useCurrency } from "@/lib/currency-context";
import { createOrderId, recordCheckoutOrders } from "@/lib/orders";

export default function CheckoutPage() {
  const { items, subtotal, clear, paymentMethod, setPaymentMethod } = useCart();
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

  useEffect(() => {
    void fetch("/api/stripe/config")
      .then((response) => response.json())
      .then((body) => setLive(Boolean(body.payments)))
      .catch(() => setLive(false));
  }, []);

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
    const subtotalUsd = convertToUsd(subtotal, "AUD");
    const tipUsdForTotal = convertToUsd(tipAud, "AUD");
    const totalUsd = checkoutTotalUsd(subtotalUsd, paymentMethod, tipUsdForTotal);
    const priceRefs = items.map((item) => item.priceRef).filter((item) => item);
    if (priceRefs.length !== items.length) {
      setError("Remove and add the cart items again so the price can be checked.");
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
          tipUsd: tipUsdForTotal,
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
    setSavedTotal(totalUsd);
    setOrderId(nextOrderId);
    recordCheckoutOrders(items, nextOrderId, tipAud);
    const priceUsd = subtotalUsd;
    const tipUsd = tipUsdForTotal;
    void fetch("/api/boosting", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        orderId: nextOrderId,
        gameName: items.length === 1 ? items[0].gameName : "Several games",
        summary: items.map((item) => `${item.gameName} ${item.serviceName}`).join(", "),
        priceUsd,
        tipUsd,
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
        totalUsd,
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
    <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1.1fr_0.9fr]">
      <form onSubmit={submit} className="rounded-3xl border border-border bg-[#171a21] p-5 shadow-sm" noValidate>
        {live ? null : <p className="rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Payments coming soon. This form does not take a card.</p>}
        <h1 className="mt-4 text-2xl font-extrabold">Checkout</h1>
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        <label className="mt-4 block text-sm font-medium" htmlFor="name">Name</label>
        <input id="name" value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-border bg-[#0f1115] px-3" />
        <label className="mt-4 block text-sm font-medium" htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-border bg-[#0f1115] px-3" />
        <label className="mt-4 block text-sm font-medium" htmlFor="tip">Optional tip ({currency})</label>
        <input id="tip" value={tip} onChange={(event) => setTip(event.target.value)} inputMode="decimal" placeholder="0" className="mt-1 h-11 w-full rounded-xl border border-border bg-[#0f1115] px-3" />
        <label className="mt-4 block text-sm font-medium" htmlFor="discord">Discord</label>
        <input id="discord" value={discord} onChange={(event) => setDiscord(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-border bg-[#0f1115] px-3" placeholder="Optional" />
        <button type="submit" disabled={!live} className="mt-6 h-12 w-full rounded-2xl bg-[#22d3ee] text-sm font-semibold text-[#041316] disabled:opacity-60">
          {live ? "Pay now" : "Payments coming soon"}
        </button>
      </form>
      <aside className="rounded-3xl border border-border bg-[#171a21] p-5 shadow-sm">
        <h2 className="font-bold">Order summary</h2>
        {items.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No items yet.</p>
        ) : (
          <ul className="mt-3 space-y-3 text-sm">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>
                  {item.gameName} {item.serviceName}
                  <span className="block text-xs text-muted-foreground">{item.summary}</span>
                </span>
                <span><Price aud={item.exampleAud} /></span>
              </li>
            ))}
          </ul>
        )}
        <CheckoutFees
          subtotalAud={subtotal}
          tipAud={Number(tip) > 0 ? Number(tip) / unitsPerAud[currency] : 0}
          method={paymentMethod}
          onMethod={setPaymentMethod}
        />
        <p className="mt-2 text-xs text-muted-foreground">Seller earnings use the subtotal only. The handling fee and payment fee go to the site. A tip has no fee.</p>
      </aside>
    </div>
  );
}
