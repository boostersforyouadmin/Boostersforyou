import { connection } from "next/server";

import { loadGameOffers, loadMarketOffer, loadSellerProfile, searchMarket } from "@/lib/buyer-market";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const seller = url.searchParams.get("seller");
  if (seller) {
    const profile = await loadSellerProfile(seller);
    if (!profile) return Response.json({ error: "Seller not found." }, { status: 404 });
    return Response.json({ seller: profile });
  }
  const kind = url.searchParams.get("kind");
  const id = url.searchParams.get("id");
  if (kind && id) {
    const offer = await loadMarketOffer(kind, id);
    if (!offer) return Response.json({ error: "Offer not found." }, { status: 404 });
    return Response.json({ offer });
  }
  const query = url.searchParams.get("q");
  if (query !== null) return Response.json(await searchMarket(query));
  const game = url.searchParams.get("game");
  if (!game) return Response.json({ error: "Missing game." }, { status: 400 });
  return Response.json({ offers: await loadGameOffers(game) });
}
