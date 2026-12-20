"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";

import { CheckoutFees } from "@/components/checkout-fees";
import { Price } from "@/components/price";
import { useCart } from "@/lib/cart";

export default function CartPage() {
  const { items, removeItem, subtotal, paymentMethod, setPaymentMethod } = useCart();

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-extrabold tracking-tight">Your cart</h1>
      {items.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-border bg-[rgba(255,255,255,0.045)] p-6 shadow-sm">
          <p className="font-medium">The cart is empty.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Configure a service and add it. Nothing is saved on a server.
          </p>
          <Link href="/#games" className="mt-4 inline-flex text-sm font-semibold text-[#c4b5fd]">
            Browse games
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">{items.length} item{items.length === 1 ? "" : "s"}</p>
          <ul className="mt-4 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="rounded-3xl border border-border bg-[rgba(255,255,255,0.045)] p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">
                      {item.gameName} {item.serviceName}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.summary}</p>
                    <p className="text-sm text-muted-foreground">{item.region}</p>
                    {item.addons.length > 0 ? (
                      <p className="mt-1 text-xs text-muted-foreground">Add-ons: {item.addons.join(", ")}</p>
                    ) : null}
                  </div>
                  <p className="text-sm font-bold text-[#c4b5fd]"><Price aud={item.exampleAud} /></p>
                </div>
                <div className="mt-3 flex gap-4 text-sm font-semibold">
                  <Link href={item.priceRef?.type === "offer" ? `/offers/${item.priceRef.kind}/${item.priceRef.listingId}` : `/games/${item.gameSlug}/${item.serviceSlug}?edit=${item.id}`} className="text-[#c4b5fd]">
                    {item.priceRef?.type === "offer" ? "View offer" : "Edit"}
                  </Link>
                  <button type="button" onClick={() => removeItem(item.id)} className="inline-flex items-center gap-1 text-zinc-500">
                    <Trash2 className="size-4" />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <CheckoutFees subtotalAud={subtotal} method={paymentMethod} onMethod={setPaymentMethod} />
          <p className="mt-2 text-xs text-muted-foreground">Fees are added at checkout. A tip, if you add one, is not included in these fees.</p>
          <Link
            href="/checkout"
            className="mt-4 flex h-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-semibold text-[#ffffff]"
          >
            Checkout
          </Link>
          <p className="mt-3 text-center text-xs text-muted-foreground">Secure checkout is not live. Cancel any time before you pay.</p>
        </>
      )}
    </div>
  );
}
