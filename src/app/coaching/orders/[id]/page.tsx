import Link from "next/link";
import { Suspense } from "react";

import { CoachingOrderView } from "@/components/coaching-order";

export const instant = false;

export default function CoachingOrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<article className="mx-auto max-w-xl px-4 py-10 text-[#c5ced6]">Loading the session…</article>}>
      <OrderLoader params={params} />
    </Suspense>
  );
}

async function OrderLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <article className="mx-auto w-full max-w-xl px-4 py-10">
      <p className="text-sm text-[#c5ced6]"><Link href="/coaching" className="text-[#22d3ee]">Coaching</Link></p>
      <CoachingOrderView id={id} />
    </article>
  );
}
