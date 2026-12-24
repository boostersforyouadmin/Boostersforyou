import { connection } from "next/server";

import { withStore } from "@/lib/marketplace-store";
import { isWowGoldGame, lowestGoldPrice, wowGoldFactions, wowGoldRealms } from "@/lib/wow-gold";

export async function GET(request: Request) {
  await connection();
  const game = new URL(request.url).searchParams.get("game") ?? "";
  if (!isWowGoldGame(game)) return Response.json({ error: "Unknown gold market." }, { status: 400 });
  const factions = wowGoldFactions(game);
  const realms = wowGoldRealms(game);
  const rows = await withStore((store) => {
    const listings = store.listings.filter((item) => item.gameSlug === game && !item.paused);
    return realms.flatMap((realm) =>
      factions.map((faction) => ({
        realm: realm.name,
        faction,
        lowestUsd: lowestGoldPrice(listings, realm.name, faction),
      })),
    );
  });
  return Response.json({ rows });
}
