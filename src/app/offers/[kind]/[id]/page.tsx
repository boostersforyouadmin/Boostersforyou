import type { Metadata } from "next";
import { Suspense } from "react";

import { OfferDetail } from "@/components/offer-detail";

export const metadata: Metadata = { title: "Offer" };

export default function OfferPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-6xl px-4 py-10 text-sm text-[#c5ced6]">Loading offer…</p>}>
      <OfferLoader params={params} />
    </Suspense>
  );
}

async function OfferLoader({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  return <OfferDetail kind={kind} id={id} />;
}
