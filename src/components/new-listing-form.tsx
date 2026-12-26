"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Coins, GraduationCap, Swords, UserRound } from "lucide-react";

import { CoachingBuyerPreview, CoachingListingFields } from "@/components/coaching-listing-fields";
import { CoachingOffer } from "@/components/coaching-offer";
import { RankStepPrices } from "@/components/rank-step-prices";
import { SchemaFields, categoryOf } from "@/components/schema-fields";
import { StreamFields } from "@/components/stream-fields";
import { WowGoldPicker } from "@/components/wow-gold-picker";
import { games as siteGames, ladders } from "@/lib/catalog";
import { coachingView, fromPriceUsd } from "@/lib/coaching-listing";
import { draftFromListing, draftPayload, emptyCoachingDraft, listingFromDraft, type CoachingDraft } from "@/lib/coaching-draft";
import type { MarketOffer } from "@/lib/buyer-market";
import { getCurrency } from "@/lib/currency-market";
import { gamesForCategory, getGameSchema, specSummary, supportsCategory, type ListingSpec } from "@/lib/game-schemas";
import { PAYOUT, feePercent, keepPercent } from "@/lib/marketplace-config";
import { listingUsesRankSlider } from "@/lib/rank-ladders";
import { startingRankPrice } from "@/lib/rank-price";
import { realArt } from "@/lib/real-art";
import type { StreamBooster } from "@/lib/stream-service";
import { isWowGoldGame } from "@/lib/wow-gold";

type Mode = "boost" | "account" | "currency" | "session";

const categories: Array<{ id: Mode; label: string; icon: typeof Swords }> = [
  { id: "boost", label: "Boosting", icon: Swords },
  { id: "account", label: "Accounts", icon: UserRound },
  { id: "currency", label: "Currency", icon: Coins },
  { id: "session", label: "Coaching", icon: GraduationCap },
];

const times = ["Within 15 min", "Within 1 hour", "Within 24 hours", "1–3 days"];
const platforms = ["PC", "PlayStation", "Xbox", "Nintendo Switch", "Mobile"];
const regions = ["NA", "EU", "OCE", "Asia", "Global"];
const genericServers = ["PC", "PlayStation", "Xbox", "Nintendo Switch", "NA", "EU", "OCE", "Asia"];
const rankKey: Record<string, keyof typeof ladders> = {
  valorant: "valorant",
  "league-of-legends": "lol",
  "dota-2": "dota",
  "apex-legends": "apex",
  "call-of-duty": "cod",
  "overwatch-2": "ow2",
  "marvel-rivals": "rivals",
  "counter-strike-2": "premier",
};

function ranksFor(slug: string) {
  return (rankKey[slug] && ladders[rankKey[slug]]) || ["Unranked", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master"];
}

function serversFor(slug: string) {
  const known = getCurrency(slug);
  if (known && known.servers.length > 0) return known.servers.map((item) => item.label);
  return genericServers;
}

function factionsFor(slug: string) {
  const known = getCurrency(slug);
  if (known?.factions && known.factions.length > 0) return known.factions.map((item) => item.label);
  if (slug.includes("warcraft")) return ["Alliance", "Horde"];
  return [];
}

function artFor(slug: string) {
  return realArt(slug).hero?.path ?? "";
}

export function NewListingForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState("");
  const [mode, setMode] = useState<Mode>("account");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [gameSlug, setGameSlug] = useState(siteGames[0]?.slug ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platform, setPlatform] = useState("PC");
  const [region, setRegion] = useState("Global");
  const [server, setServer] = useState("PC");
  const [faction, setFaction] = useState("");
  const [highlights, setHighlights] = useState("");
  const [service, setService] = useState("");
  const [currentRank, setCurrentRank] = useState("");
  const [targetRank, setTargetRank] = useState("");
  const [language, setLanguage] = useState("English");
  const [rank, setRank] = useState("");
  const [experience, setExperience] = useState("");
  const [availability, setAvailability] = useState("");
  const [methods, setMethods] = useState<string[]>(["Trade"]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [minOrder, setMinOrder] = useState("1");
  const [deliveryMode, setDeliveryMode] = useState<"manual" | "instant">("manual");
  const [deliveryTime, setDeliveryTime] = useState(times[1]);
  const [privateNote, setPrivateNote] = useState("");
  const [spec, setSpec] = useState<ListingSpec>({});
  const [tops, setTops] = useState({ account: false, boost: false, currency: false, session: false });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [rankStepPrices, setRankStepPrices] = useState<Record<string, number>>({});
  const [rpPrice, setRpPrice] = useState("");
  const [streamEnabled, setStreamEnabled] = useState(false);
  const [streamBoosters, setStreamBoosters] = useState<StreamBooster[]>([]);
  const [coachingDraft, setCoachingDraft] = useState<CoachingDraft>(emptyCoachingDraft);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") ?? "";
    const kind = params.get("kind");
    if (kind === "boost" || kind === "account" || kind === "currency" || kind === "session") setMode(kind);
    void Promise.all([fetch("/api/marketplace?view=seller").then((response) => response.json()), fetch("/api/coaching?view=seller").then((response) => response.json())]).then(([seller, coach]) => {
      if (seller?.error === "Sign in required." || seller?.application?.status !== "approved") {
        router.replace("/become-a-seller");
        return;
      }
      const fees = seller?.categoryFees ?? {};
      setTops({
        currency: Boolean(fees.currency?.topRanked ?? seller?.stats?.topRanked),
        account: Boolean(fees.accounts?.topRanked),
        boost: Boolean(fees.boosting?.topRanked),
        session: Boolean(coach?.stats?.topRanked),
      });
      if (!id) {
        setReady(true);
        return;
      }
      setEditing(id);
      const account = (seller.accountListings ?? []).find((item: { id: string }) => item.id === id);
      const boost = (seller.boostListings ?? []).find((item: { id: string }) => item.id === id);
      const currency = (seller.listings ?? []).find((item: { id: string }) => item.id === id);
      const session = (coach.listings ?? []).find((item: { id: string }) => item.id === id);
      const row = kind === "boost" ? boost : kind === "currency" ? currency : kind === "session" ? session : account ?? boost ?? currency ?? session;
      if (account && row === account) {
        setMode("account");
        setGameSlug(account.gameSlug);
        setTitle(account.title ?? "");
        setDescription(account.description ?? "");
        setPlatform(account.platform || "PC");
        setRegion(account.region || "Global");
        setRank(account.rank || "");
        setServer(account.server || "PC");
        setHighlights(account.highlights ?? "");
        setPhotos(account.screenshots ?? []);
        setPrice(String(account.priceUsd ?? ""));
        setStock(String(account.stock ?? 1));
        setDeliveryMode(account.deliveryMode === "instant" ? "instant" : "manual");
        setDeliveryTime(account.deliveryEta || times[1]);
        setPrivateNote(account.privateNote ?? "");
        if (account.spec) setSpec(account.spec);
      } else if (boost && row === boost) {
        setMode("boost");
        setGameSlug(boost.gameSlug);
        setTitle(boost.title ?? "");
        setDescription(boost.description ?? "");
        setServer(boost.server || "PC");
        setService(boost.service ?? "");
        setCurrentRank(boost.currentRank ?? "");
        setTargetRank(boost.targetRank ?? "");
        setPhotos(boost.screenshots ?? []);
        setPrice(String(boost.priceUsd ?? ""));
        setDeliveryTime(/^instant(\s+delivery)?$/i.test(boost.eta || "") ? times[2] : boost.eta || times[1]);
        setDeliveryMode("manual");
        setPrivateNote(boost.privateNote ?? "");
        if (boost.spec) setSpec(boost.spec);
        setRankStepPrices(boost.rankStepPrices ?? boost.spec?.rankStepPrices ?? {});
        setRpPrice(boost.rpPricePerBlock || boost.spec?.rpPricePerBlock ? String(boost.rpPricePerBlock ?? boost.spec?.rpPricePerBlock) : "");
        setStreamEnabled(Boolean(boost.streamEnabled ?? boost.spec?.streamEnabled));
        setStreamBoosters(boost.spec?.streamBoosters ?? []);
      } else if (currency && row === currency) {
        setMode("currency");
        setGameSlug(currency.gameSlug);
        setServer(currency.server || "PC");
        setFaction(currency.faction || "");
        setMethods(String(currency.deliveryMethod || "Trade").split(", ").filter(Boolean));
        setPhotos(currency.screenshots ?? []);
        setPrice(String(currency.rateUsd ?? ""));
        setStock(String(currency.stock ?? 1));
        setMinOrder(String(currency.minOrder ?? 1));
        setDeliveryTime(/^instant(\s+delivery)?$/i.test(currency.deliveryTime || "") ? times[2] : currency.deliveryTime || times[1]);
        if (currency.spec) setSpec(currency.spec);
      } else if (session && row === session) {
        setMode("session");
        setGameSlug(session.gameSlug);
        setTitle(session.title ?? "");
        setDescription(session.description ?? "");
        setRegion(session.region || "Global");
        setLanguage(session.language || "English");
        setExperience(session.rank || "");
        setAvailability(/^instant(\s+delivery)?$/i.test(session.availability || "") ? "" : session.availability || "");
        setDeliveryTime(/^instant(\s+delivery)?$/i.test(session.availability || "") || !times.includes(session.availability || "") ? times[1] : session.availability || times[1]);
        setPhotos(session.screenshots ?? []);
        setPrice(String(session.priceUsd ?? ""));
        setPrivateNote(session.privateNote ?? "");
        if (session.spec) setSpec(session.spec);
        setCoachingDraft(draftFromListing(session));
      }
      setReady(true);
    });
  }, [router]);

  useEffect(() => {
    if (mode !== "account") setDeliveryMode("manual");
  }, [mode]);

  useEffect(() => {
    if (!supportsCategory(gameSlug, categoryOf[mode])) {
      const next = siteGames.find((game) => supportsCategory(game.slug, categoryOf[mode]));
      if (next) setGameSlug(next.slug);
    }
  }, [mode, gameSlug]);

  useEffect(() => {
    const servers = serversFor(gameSlug);
    if (!servers.includes(server)) setServer(servers[0] ?? "PC");
    const factions = factionsFor(gameSlug);
    if (faction && !factions.includes(faction)) setFaction(factions[0] ?? "");
    if (!faction && factions.length) setFaction(factions[0]);
  }, [gameSlug, server, faction]);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return gamesForCategory(categoryOf[mode])
      .filter((game) => !needle || game.name.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name, "en"));
  }, [query, mode]);
  function chooseMode(next: Mode) {
    setMode(next);
    if (supportsCategory(gameSlug, categoryOf[next])) return;
    const first = gamesForCategory(categoryOf[next]).sort((a, b) => a.name.localeCompare(b.name, "en"))[0];
    setGameSlug(first?.slug ?? "");
    setSpec({});
  }
  const selected = siteGames.find((game) => game.slug === gameSlug);
  const factions = factionsFor(gameSlug);
  const amount = mode === "session" ? fromPriceUsd(coachingDraft.options, 0) : Number(price);
  const top = tops[mode];
  const keepRate = top ? PAYOUT.seller.topKeep : PAYOUT.seller.keep;
  const fee = Number.isFinite(amount) && amount > 0 ? amount * (1 - keepRate) : 0;
  const keep = Number.isFinite(amount) && amount > 0 ? amount * keepRate : 0;
  const payoutOption = coachingDraft.options.find((option) => option.priceType !== "custom_quote" && option.priceUsd === amount) ?? coachingDraft.options.find((option) => option.priceType !== "custom_quote");
  const hold = mode === "account" ? "Account sales clear 7 days after the buyer confirms delivery." : "Releases when the buyer confirms, or 24 hours after delivery.";

  async function addPhotos(list: FileList | null) {
    if (!list) return;
    const room = 5 - photos.length;
    const files = Array.from(list).slice(0, room);
    setUploading(true);
    setError("");
    try {
      for (const file of files) {
        const body = new FormData();
        body.set("file", file);
        const response = await fetch("/api/listing-photos", { method: "POST", body });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not upload that photo.");
        setPhotos((current) => [...current, payload.url].slice(0, 5));
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not upload that photo.");
    } finally {
      setUploading(false);
    }
  }

  async function publish(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    const id = editing || undefined;
    const place = spec.realm || spec.world || spec.server || spec.league || spec.ruleset || spec.region || spec.platform || ((mode === "boost" || mode === "account") ? "Any" : "Global");
    const allowedDelivery = getGameSchema(gameSlug)?.currency?.deliveryMethods ?? [];
    const delivery = (spec.highlights?.delivery ?? "").split(",").map((item) => item.trim()).filter((item) => allowedDelivery.includes(item)).join(", ");
    if (!gameSlug || !supportsCategory(gameSlug, categoryOf[mode])) {
      setSending(false);
      setError("Choose a game for this category.");
      return;
    }
    const slider = mode === "boost" && listingUsesRankSlider(gameSlug, spec.serviceType || service);
    const sliderStart = slider ? startingRankPrice(gameSlug, spec.serviceType || service, rankStepPrices, Number(rpPrice)) : null;
    if (slider && !(sliderStart && sliderStart > 0)) {
      setSending(false);
      setError("Set a price for every rank step.");
      return;
    }
    const coachingPrice = mode === "session" ? fromPriceUsd(coachingDraft.options, 0) : amount;
    if (mode === "session") {
      if (coachingDraft.title.trim().length < 3) {
        setSending(false);
        setError("Add a title.");
        return;
      }
      if (!(coachingPrice > 0)) {
        setSending(false);
        setError("Add a price to at least one coaching option.");
        return;
      }
    } else if (!slider && (!(amount > 0) || amount > 100_000)) {
      setSending(false);
      setError("Enter a price greater than $0 and up to $100,000.");
      return;
    }
    if (mode === "currency" && isWowGoldGame(gameSlug) && !spec.realm) {
      setSending(false);
      setError("Choose a realm and faction for this gold listing.");
      return;
    }
    if (mode === "currency") {
      const stockCount = Number(stock);
      const minimum = Number(minOrder);
      if (!Number.isInteger(stockCount) || stockCount < 1 || stockCount > 1_000_000_000) {
        setSending(false);
        setError("Enter a whole stock of at least 1.");
        return;
      }
      if (!Number.isInteger(minimum) || minimum < 1 || minimum > stockCount) {
        setSending(false);
        setError("Enter a whole minimum order that does not exceed the stock.");
        return;
      }
      if (!delivery) {
        setSending(false);
        setError("Choose at least one delivery method.");
        return;
      }
    } else if (mode !== "session" && title.trim().length < 3) {
      setSending(false);
      setError("Add a title.");
      return;
    }
    const coachingSave = draftPayload(coachingDraft);
    const payload =
      mode === "currency"
        ? { action: "save-listing", id, gameSlug, server: place, faction: spec.faction || "", rateUsd: amount, stock: Number(stock), minOrder: Number(minOrder), deliveryMethod: delivery, deliveryTime, screenshots: photos, spec }
        : mode === "boost"
          ? { action: "save-boost", id, gameSlug, title, description, priceUsd: spec.raidRuns?.length ? spec.raidRuns[0].pricePerSlotUsd : sliderStart ?? amount, server: place || "Any", currentRank: spec.currentRank || currentRank, targetRank: spec.targetRank || targetRank, service: spec.serviceType || service.trim() || "Custom boost", eta: deliveryTime, screenshots: photos, privateNote: "", spec: { ...spec, rankStepPrices, rpPricePerBlock: Number(rpPrice) || undefined, streamEnabled, streamBoosters }, rankStepPrices, rpPricePerBlock: Number(rpPrice) || undefined, streamEnabled, streamBoosters }
          : mode === "session"
            ? { action: "save-listing", id, gameSlug, ...coachingSave, priceUsd: coachingPrice, privateNote: "", spec }
            : { action: "save-account", id, gameSlug, title, description, rank: spec.highlights?.Rank || rank || ranksFor(gameSlug)[0] || "Unranked", region: spec.region || region || "Global", platform: spec.platform || platform, server: place, highlights: specSummary(spec).join(" · "), stock: Number(stock), priceUsd: amount, screenshots: photos, deliveryMode, deliveryEta: deliveryTime, privateNote: deliveryMode === "instant" ? privateNote : "", deliveryMethod: deliveryMode === "instant" ? "Instant delivery" : "Manual delivery", spec };
    const response = await fetch(mode === "session" ? "/api/coaching" : "/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(body.error ?? "Could not publish the listing.");
      return;
    }
    router.push("/seller");
  }

  if (!ready) return <p className="px-4 py-16 text-sm text-[#c5ced6]">Loading…</p>;

  const summary = (
    <aside className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4 lg:sticky lg:top-24">
      <h2 className="text-sm font-bold text-white">Payout summary</h2>
      <p className="mt-2 text-xs text-[#8b98a5]">{categories.find((item) => item.id === mode)?.label} · {selected?.name}{mode === "session" && payoutOption?.name ? ` · ${payoutOption.name}` : mode === "currency" ? ` · ${server}` : mode === "session" ? "" : ` · ${region}`}</p>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between text-[#c5ced6]"><dt>{mode === "session" ? "Option price" : "Listing price"}</dt><dd>${Number.isFinite(amount) ? amount.toFixed(2) : "0.00"}</dd></div>
        <div className="flex justify-between text-[#c5ced6]"><dt>Marketplace fee ({feePercent(keepRate)}%)</dt><dd>−${fee.toFixed(2)}</dd></div>
        <div className="flex items-end justify-between border-t border-white/10 pt-3"><dt className="font-bold text-white">You keep</dt><dd className="text-2xl font-extrabold text-[#c4b5fd]">${keep.toFixed(2)}</dd></div>
      </dl>
      <p className="mt-4 rounded-xl bg-[#0b0d14] px-3 py-2 text-xs leading-5 text-[#c5ced6]">Drops to {feePercent(PAYOUT.seller.topKeep)}% after {PAYOUT.seller.topMinSales} sales in a category with a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating. Tips are yours in full.</p>
      <p className="mt-2 rounded-xl bg-[#0b0d14] px-3 py-2 text-xs leading-5 text-[#c5ced6]">{hold}</p>
      <p className="mt-3 text-xs text-[#8b98a5]">Buyers also pay a 2% handling fee (min $0.50). This does not come out of your payout.</p>
      {mode === "session" ? <button type="button" onClick={() => setPreviewOpen(true)} className="mt-3 h-11 w-full rounded-xl border border-white/15 text-sm font-bold text-white">Preview listing</button> : null}
    </aside>
  );

  const previewOffer: MarketOffer | null = mode === "session" ? (() => {
    const listing = listingFromDraft(coachingDraft, gameSlug);
    const view = coachingView(listing);
    return {
      id: "preview",
      kind: "coaching",
      gameSlug,
      gameName: selected?.name ?? "Game",
      title: coachingDraft.title || "Your coaching title",
      chips: [],
      server: null,
      service: "Coaching",
      priceUsd: view.fromPriceUsd,
      priceAud: null,
      priceFrom: view.priceFrom,
      priceNote: null,
      href: "#",
      seller: null,
      art: view.media.find((item) => item.kind === "photo")?.url || artFor(gameSlug),
      detail: coachingDraft.description,
      fields: [],
      buy: "coaching",
      screenshots: view.media.map((item) => item.url),
      coaching: { ...view, sellerId: null },
    };
  })() : null;

  return (
    <form onSubmit={publish} className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 pb-28">
      <Link href="/seller" className="text-sm font-semibold text-[#c5ced6]">← Back to Seller Desk</Link>
      <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">{editing ? "Edit listing" : "New Listing"}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">{mode === "session" ? "Pick a category and game, then describe your coaching your way. Add photos, build your own options and set your own prices." : "Pick a category and game, add your details, set a price. Your listing goes live straight away."}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <h2 className="text-sm font-bold text-white">1. Category & game</h2>
            <p className="mt-3 text-xs font-semibold text-[#8b98a5]">Category</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {categories.map((item) => {
                const Icon = item.icon;
                const on = mode === item.id;
                return (
                  <button key={item.id} type="button" onClick={() => chooseMode(item.id)} className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold ${on ? "border-[#c4b5fd] bg-[rgba(139,92,246,0.28)] text-white" : "border-white/10 text-[#c5ced6]"}`}>
                    <Icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>
            <label className="mt-4 block text-xs font-semibold text-[#8b98a5]">Game
              <button type="button" onClick={() => setOpen((value) => !value)} className="mt-2 flex h-11 w-full items-center gap-2 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-left text-sm text-white">
                {artFor(gameSlug) ? <img src={artFor(gameSlug)} alt="" className="size-6 rounded object-cover" /> : null}
                {selected?.name ?? "Choose a game"}
              </button>
            </label>
            {open ? (
              <div className="mt-2 rounded-xl border border-white/10 bg-[#0b0d14] p-2">
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games" className="h-10 w-full rounded-lg border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm text-white" />
                <ul className="mt-2 max-h-72 overflow-y-auto">
                  {matches.map((game) => (
                    <li key={game.slug}>
                      <button type="button" onClick={() => { setGameSlug(game.slug); setSpec({}); setOpen(false); setQuery(""); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-white hover:bg-white/5">
                        {artFor(game.slug) ? <img src={artFor(game.slug)} alt="" className="size-6 rounded object-cover" /> : <span className="size-6 rounded bg-white/10" />}
                        {game.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="mt-2 text-xs text-[#8b98a5]">Can&apos;t find your game? <Link href={`/contact?notes=${encodeURIComponent("I want to sell a game that is not listed yet.")}`} className="font-semibold text-[#c4b5fd]">Request a game</Link></p>
          </section>

          {mode === "session" ? <CoachingListingFields draft={coachingDraft} onChange={setCoachingDraft} onError={setError} /> : (
          <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <h2 className="text-sm font-bold text-white">2. Listing details</h2>
            {mode !== "currency" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Title
                <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" />
              </label>
            ) : null}
            {mode !== "currency" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Description
                <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={4} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 py-2 text-sm text-white" />
              </label>
            ) : null}
            {mode === "currency" && isWowGoldGame(gameSlug) ? (
              <div className="mt-3">
                <WowGoldPicker
                  gameSlug={gameSlug}
                  realm={spec.realm ?? ""}
                  faction={spec.faction ?? "Alliance"}
                  onRealm={(realm, region) => setSpec({ ...spec, realm, region: region || spec.region })}
                  onFaction={(faction) => setSpec({ ...spec, faction })}
                />
              </div>
            ) : null}
            <SchemaFields mode={mode} gameSlug={gameSlug} value={spec} onChange={setSpec} />
            {mode === "boost" ? <StreamFields enabled={streamEnabled} boosters={streamBoosters} onEnabled={setStreamEnabled} onBoosters={setStreamBoosters} /> : null}
            <div className="mt-4">
              <p className="text-xs font-semibold text-[#8b98a5]">Photos (optional, up to 5)</p>
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => { event.preventDefault(); void addPhotos(event.dataTransfer.files); }}
                className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#0b0d14] px-3 py-6 text-center text-sm text-[#c5ced6]"
              >
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => void addPhotos(event.target.files)} />
                {uploading ? "Uploading…" : "Drop photos here or browse from device"}
                <span className="mt-1 text-xs text-[#8b98a5]">JPG, PNG, WebP · {photos.length} of 5 added</span>
              </label>
              {photos.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {photos.map((src) => (
                    <li key={src} className="relative">
                      <img src={src} alt="" className="h-16 w-16 rounded-lg object-cover" />
                      <button type="button" aria-label="Remove photo" onClick={() => setPhotos((current) => current.filter((item) => item !== src))} className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-black text-xs text-white">×</button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </section>
          )}

          {mode === "session" ? null : (
          <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <h2 className="text-sm font-bold text-white">3. Pricing & delivery</h2>
            {mode === "boost" && listingUsesRankSlider(gameSlug, spec.serviceType || service) ? (
              <RankStepPrices gameSlug={gameSlug} serviceType={spec.serviceType || service} prices={rankStepPrices} rpPrice={rpPrice} onPrices={setRankStepPrices} onRpPrice={setRpPrice} />
            ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#8b98a5]">{mode === "currency" ? (getGameSchema(gameSlug)?.currency?.unitLabel ?? "Price per unit") : "Price"}
                <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" />
              </label>
              <label className="text-xs font-semibold text-[#8b98a5]">Stock
                <input value={stock} onChange={(event) => setStock(event.target.value)} inputMode="numeric" required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" />
              </label>
              {mode === "currency" ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Minimum order
                  <input value={minOrder} onChange={(event) => setMinOrder(event.target.value)} inputMode="numeric" required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" />
                </label>
              ) : null}
            </div>
            )}
            <p className="mt-3 text-sm font-semibold text-[#c4b5fd] lg:hidden">You keep ${keep.toFixed(2)} after the {feePercent(keepRate)}% fee. {hold}</p>
            {mode === "boost" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Start / completion time
                <select value={times.includes(deliveryTime) ? deliveryTime : times[2]} onChange={(event) => setDeliveryTime(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white">{times.map((item) => <option key={item}>{item}</option>)}</select>
              </label>
            ) : mode === "currency" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Delivery time
                <select value={deliveryTime} onChange={(event) => setDeliveryTime(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white">{times.map((item) => <option key={item}>{item}</option>)}</select>
              </label>
            ) : (
              <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-[#8b98a5]">Delivery mode</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className={`rounded-xl border p-3 text-sm ${deliveryMode === "manual" ? "border-[#c4b5fd]" : "border-white/10"}`}>
                    <span className="flex items-center gap-2 font-semibold text-white"><input type="radio" name="delivery" checked={deliveryMode === "manual"} onChange={() => setDeliveryMode("manual")} /> Manual delivery</span>
                    <span className="mt-1 block text-xs text-[#8b98a5]">You hand the order over after the buyer pays.</span>
                    {deliveryMode === "manual" ? <select value={deliveryTime} onChange={(event) => setDeliveryTime(event.target.value)} className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#0b0d14] px-2 text-xs text-white">{times.map((item) => <option key={item}>{item}</option>)}</select> : null}
                  </label>
                  <label className={`rounded-xl border p-3 text-sm ${deliveryMode === "instant" ? "border-[#c4b5fd]" : "border-white/10"}`}>
                    <span className="flex items-center gap-2 font-semibold text-white"><input type="radio" name="delivery" checked={deliveryMode === "instant"} onChange={() => setDeliveryMode("instant")} /> Instant delivery</span>
                    <span className="mt-1 block text-xs text-[#8b98a5]">Details stay private until the buyer has paid.</span>
                  </label>
                </div>
                {deliveryMode === "instant" ? <textarea value={privateNote} onChange={(event) => setPrivateNote(event.target.value)} rows={3} placeholder="Private delivery details" className="mt-3 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 py-2 text-sm text-white" /> : null}
              </fieldset>
            )}
            <div className="mt-4 lg:hidden">{summary}</div>
          </section>
          )}
          {mode === "session" ? <div className="lg:hidden"><CoachingBuyerPreview draft={coachingDraft} /><div className="mt-4">{summary}</div></div> : null}
          {error ? <p className="text-sm text-amber-300">{error}</p> : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Link href="/seller" className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Cancel</Link>
            {mode === "session" ? <button type="button" onClick={() => setPreviewOpen(true)} className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Preview listing</button> : null}
            <button type="submit" disabled={sending || uploading} className="h-11 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-5 text-sm font-bold text-[#ffffff]">{sending ? "Publishing…" : "Publish Listing"}</button>
          </div>
        </div>
        <div className="hidden lg:block space-y-4">
          {mode === "session" ? <CoachingBuyerPreview draft={coachingDraft} /> : null}
          {summary}
        </div>
      </div>
      {previewOpen && previewOffer ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b0d14]/95">
          <div className="sticky top-0 z-10 flex justify-end border-b border-white/10 bg-[#0b0d14] px-4 py-3">
            <button type="button" onClick={() => setPreviewOpen(false)} className="h-10 rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Close preview</button>
          </div>
          <CoachingOffer offer={previewOffer} preview />
        </div>
      ) : null}
    </form>
  );
}
