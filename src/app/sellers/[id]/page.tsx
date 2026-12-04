import type { Metadata } from "next";
import { Suspense } from "react";

import { SellerProfile } from "@/components/seller-profile";

export const metadata: Metadata = { title: "Seller" };

export default function SellerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-6xl px-4 py-10 text-sm text-[#c5ced6]">Loading seller…</p>}>
      <SellerLoader params={params} />
    </Suspense>
  );
}

async function SellerLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SellerProfile id={id} />;
}
