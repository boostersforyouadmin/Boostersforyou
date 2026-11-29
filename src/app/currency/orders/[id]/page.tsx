import { Suspense } from "react";

import { CurrencyOrder } from "@/components/currency-order";

export const instant = false;

export default function CurrencyOrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<article className="mx-auto max-w-xl px-4 py-10 text-[#c5ced6]">Loading order…</article>}>
      <OrderLoader params={params} />
    </Suspense>
  );
}

async function OrderLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CurrencyOrder id={id} />;
}
