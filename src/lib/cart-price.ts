import { getListing } from "@/lib/accounts";
import { examplePrice, getOffer } from "@/lib/catalog";
import { isCartPriceRef, type CartPriceRef } from "@/lib/cart-ref";
import { convertToUsd } from "@/lib/currency";
import { getCurrency } from "@/lib/currency-market";
import { buyerCurrencyUnitName } from "@/lib/game-schemas";
import { fromPriceUsd, getCatalogueService, type OptionChoice } from "@/lib/game-catalogue";
import { listingUsesRankSlider } from "@/lib/rank-ladders";
import { listingRankPrices, listingRpPrice, priceRankSelection } from "@/lib/rank-price";
import { withStore } from "@/lib/marketplace-store";

export type PricedLine = { label: string; usd: number };

function money(value: number) {
  return Math.round(value * 100) / 100;
}

function cataloguePrice(base: number, choices: OptionChoice[]) {
  let add = 0;
  let percent = 0;
  let packagePrice: number | null = null;
  for (const choice of choices) {
    if (choice.mode === "quote") return null;
    if (choice.mode === "package" && choice.priceUsd != null) packagePrice = choice.priceUsd;
    if (choice.mode === "add" && choice.priceUsd != null) add += choice.priceUsd;
    if (choice.mode === "percent" && choice.priceUsd != null) percent += choice.priceUsd;
  }
  return Math.max(0, ((packagePrice ?? base) + add) * (1 + percent / 100));
}

async function priceOne(item: CartPriceRef): Promise<{ ok: true; line: PricedLine } | { ok: false; error: string }> {
  if (item.type === "example-account") {
    const listing = getListing(item.gameSlug, item.listingId);
    if (!listing) return { ok: false, error: "That account is not available." };
    return { ok: true, line: { label: `${listing.gameName} ${listing.rank} account`, usd: money(convertToUsd(listing.priceAud, "AUD")) } };
  }
  if (item.type === "configurator") {
    const offer = getOffer(item.gameSlug, item.serviceSlug);
    if (!offer) return { ok: false, error: "That service is not available." };
    const amount = item.amount ?? offer.countMin;
    const price = examplePrice(offer, { current: item.current ?? "", desired: item.desired ?? "", amount, addons: item.addons ?? [] });
    if (!(price > 0)) return { ok: false, error: "That service has no price." };
    return { ok: true, line: { label: `${offer.game.name} ${offer.service.name}`, usd: money(convertToUsd(price, "AUD")) } };
  }
  if (item.type === "catalogue") {
    const found = getCatalogueService(item.gameSlug, item.serviceSlug);
    if (!found) return { ok: false, error: "That service is not available." };
    const base = fromPriceUsd(found.service);
    if (base == null) return { ok: false, error: "That service has no price." };
    const known = new Map<string, OptionChoice>();
    for (const group of found.service.optionGroups ?? []) {
      for (const choice of group.choices) known.set(choice.id, choice);
    }
    const choices: OptionChoice[] = [];
    for (const id of item.choiceIds ?? []) {
      const choice = known.get(id);
      if (!choice) return { ok: false, error: "That service option is not available." };
      choices.push(choice);
    }
    const price = cataloguePrice(base, choices);
    if (price == null || !(price > 0)) return { ok: false, error: "That service needs a written quote." };
    return { ok: true, line: { label: `${found.game.name} ${found.service.name}`, usd: money(price) } };
  }
  const priced = await withStore((store) => {
    if (item.kind === "accounts") {
      const listing = (store.accountListings ?? []).find((row) => row.id === item.listingId && !row.paused);
      return listing ? { label: listing.title, usd: listing.priceUsd } : null;
    }
    if (item.kind === "coaching") {
      const listing = (store.coachingListings ?? []).find((row) => row.id === item.listingId && !row.paused);
      return listing ? { label: listing.title, usd: listing.priceUsd } : null;
    }
    if (item.kind === "boosting") {
      const listing = (store.boostListings ?? []).find((row) => row.id === item.listingId && !row.paused);
      if (!listing) return null;
      const run = item.raidRunId ? listing.spec?.raidRuns?.find((row) => row.id === item.raidRunId) : undefined;
      const slots = run ? Math.floor(item.amount ?? 1) : 1;
      if (item.raidRunId && (!run || !Number.isInteger(slots) || slots < 1 || run.openSlots < slots || Date.parse(run.startUtc) <= Date.now())) return null;
      if (!run && listingUsesRankSlider(listing.gameSlug, listing.service)) {
        const priced = priceRankSelection({
          gameSlug: listing.gameSlug,
          serviceType: listing.service,
          rankStepPrices: listingRankPrices(listing),
          rpPricePerBlock: listingRpPrice(listing),
          currentRank: item.currentRank,
          desiredRank: item.desiredRank,
          currentRp: item.currentRp,
          desiredRp: item.desiredRp,
          mode: item.rankMode,
        });
        if (!priced.ok) return null;
        return { label: listing.title, usd: priced.usd };
      }
      return { label: run ? `${listing.title} · ${run.raidName}` : listing.title, usd: run ? run.pricePerSlotUsd * slots : listing.priceUsd };
    }
    const listing = store.listings.find((row) => row.id === item.listingId && !row.paused);
    if (!listing) return null;
    const game = getCurrency(listing.gameSlug);
    const amount = item.amount ?? listing.minOrder;
    if (!(amount >= listing.minOrder) || amount > listing.stock) return null;
    const per = game?.per ?? 1;
    const unit = buyerCurrencyUnitName(listing.gameSlug, listing.spec, game?.currency ?? "currency");
    return { label: `${game?.name ?? listing.gameSlug} ${unit}`, usd: (amount / per) * listing.rateUsd };
  });
  if (!priced || !(priced.usd > 0)) return { ok: false, error: "That offer is not available." };
  return { ok: true, line: { label: priced.label, usd: money(priced.usd) } };
}

export async function priceCartItems(items: unknown) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) return { ok: false as const, error: "Add a valid item before checkout." };
  const lines: PricedLine[] = [];
  for (const item of items) {
    if (!isCartPriceRef(item)) return { ok: false as const, error: "That cart item is not available." };
    const priced = await priceOne(item);
    if (!priced.ok) return { ok: false as const, error: priced.error };
    lines.push(priced.line);
  }
  const subtotalUsd = money(lines.reduce((sum, line) => sum + line.usd, 0));
  if (!(subtotalUsd > 0)) return { ok: false as const, error: "That cart has no price." };
  return { ok: true as const, lines, subtotalUsd };
}
