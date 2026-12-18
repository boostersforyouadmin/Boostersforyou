"use client";

import { useRouter } from "next/navigation";

import { useCart } from "@/lib/cart";
import type { AccountListing } from "@/lib/accounts";

export function AccountPurchase({ listing }: { listing: AccountListing }) {
  const cart = useCart();
  const router = useRouter();

  function add() {
    cart.addItem({
      gameSlug: listing.gameSlug,
      gameName: listing.gameName,
      serviceSlug: `account-${listing.id}`,
      serviceName: `${listing.rank} account`,
      summary: `${listing.rank} · ${listing.region} · example account`,
      region: listing.region === "NA" ? "North America" : "Oceania",
      queue: "Account transfer",
      addons: listing.tags,
      exampleAud: listing.priceAud,
      priceRef: { type: "example-account", gameSlug: listing.gameSlug, listingId: listing.id },
    });
    router.push("/cart");
  }

  return (
    <button type="button" onClick={add} className="mt-6 h-12 rounded-xl bg-[#22d3ee] px-5 text-sm font-bold text-[#041316]">
      Add to cart
    </button>
  );
}
