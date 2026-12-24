import { connection } from "next/server";

import { sellerPublicId } from "@/lib/buyer-market";
import { withStore } from "@/lib/marketplace-store";
import { codesMatch, embedSrc, parseStreamUrl } from "@/lib/stream-service";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as { sellerId?: string; listingId?: string; code?: string };
  const sellerId = typeof body.sellerId === "string" ? body.sellerId.trim() : "";
  const listingId = typeof body.listingId === "string" ? body.listingId.trim() : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!sellerId || code.length < 4) return Response.json({ error: "Enter the watch code." }, { status: 400 });

  const match = await withStore((store) => {
    const listings = (store.boostListings ?? []).filter((listing) => !listing.paused && (listing.streamEnabled || listing.spec?.streamEnabled) && sellerPublicId(listing.sellerEmail) === sellerId);
    const scoped = listingId ? listings.filter((listing) => listing.id === listingId) : listings;
    for (const listing of scoped) {
      for (const booster of listing.spec?.streamBoosters ?? []) {
        if (!codesMatch(booster.watchCode, code)) continue;
        const parsed = parseStreamUrl(booster.url);
        if (!parsed) continue;
        return { name: booster.name, embedKey: parsed.embed };
      }
    }
    return null;
  });

  if (!match) return Response.json({ error: "That code does not open a stream." }, { status: 404 });
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "www.boostersforyou.com";
  const embed = embedSrc(match.embedKey, host.split(":")[0] ?? host);
  if (!embed) return Response.json({ error: "That code does not open a stream." }, { status: 404 });
  return Response.json({ name: match.name, embed });
}
