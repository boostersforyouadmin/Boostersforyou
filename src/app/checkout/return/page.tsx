import Link from "next/link";

export default function CheckoutReturnPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Payment</p>
      <h1 className="mt-2 text-3xl font-extrabold text-white">Payment received</h1>
      <p className="mt-3 text-sm text-[#c5ced6]">Stripe confirmed the checkout. The order is marked paid when the webhook arrives. The seller is paid after you confirm delivery, or automatically after the hold window.</p>
      <Link href="/account/orders" className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">
        View orders
      </Link>
    </div>
  );
}
