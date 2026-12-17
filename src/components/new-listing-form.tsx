"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Coins, GraduationCap, Swords, UserRound } from "lucide-react";

import { games as siteGames, ladders } from "@/lib/catalog";
import { getCurrency } from "@/lib/currency-market";
import { PAYOUT, feePercent, keepPercent } from "@/lib/marketplace-config";
import { realArt } from "@/lib/real-art";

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
  const [top, setTop] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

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
      setTop(Boolean(seller?.stats?.topRanked));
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
        setDeliveryTime(boost.eta || times[1]);
        setPrivateNote(boost.privateNote ?? "");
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
        setDeliveryTime(currency.deliveryTime || times[1]);
      } else if (session && row === session) {
        setMode("session");
        setGameSlug(session.gameSlug);
        setTitle(session.title ?? "");
        setDescription(session.description ?? "");
        setRegion(session.region || "Global");
        setLanguage(session.language || "English");
        setExperience(session.rank || "");
        setAvailability(session.availability || "");
        setPhotos(session.screenshots ?? []);
        setPrice(String(session.priceUsd ?? ""));
        setPrivateNote(session.privateNote ?? "");
      }
      setReady(true);
    });
  }, [router]);

  useEffect(() => {
    const servers = serversFor(gameSlug);
    if (!servers.includes(server)) setServer(servers[0] ?? "PC");
    const factions = factionsFor(gameSlug);
    if (faction && !factions.includes(faction)) setFaction(factions[0] ?? "");
    if (!faction && factions.length) setFaction(factions[0]);
  }, [gameSlug, server, faction]);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return siteGames.filter((game) => !needle || game.name.toLowerCase().includes(needle)).slice(0, 12);
  }, [query]);
  const selected = siteGames.find((game) => game.slug === gameSlug);
  const factions = factionsFor(gameSlug);
  const amount = Number(price);
  const keepRate = top ? PAYOUT.seller.topKeep : PAYOUT.seller.keep;
  const fee = Number.isFinite(amount) && amount > 0 ? amount * (1 - keepRate) : 0;
  const keep = Number.isFinite(amount) && amount > 0 ? amount * keepRate : 0;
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
    const payload =
      mode === "currency"
        ? { action: "save-listing", id, gameSlug, server, faction: factions.length ? faction : "", rateUsd: amount, stock: Number(stock), minOrder: Number(minOrder), deliveryMethod: methods.join(", ") || "Trade", deliveryTime, screenshots: photos }
        : mode === "boost"
          ? { action: "save-boost", id, gameSlug, title, description, priceUsd: amount, server, currentRank, targetRank, service: service.trim() || "Custom boost", eta: deliveryMode === "instant" ? "Instant" : deliveryTime, screenshots: photos, privateNote: deliveryMode === "instant" ? privateNote : "" }
          : mode === "session"
            ? { action: "save-listing", id, gameSlug, title, description, priceUsd: amount, region, language, rank: experience, availability: deliveryMode === "instant" ? `Instant · ${availability}`.trim() : availability || deliveryTime, screenshots: photos, privateNote: deliveryMode === "instant" ? privateNote : "" }
            : { action: "save-account", id, gameSlug, title, description, rank: rank || ranksFor(gameSlug)[0] || "Unranked", region, platform, server, highlights, stock: Number(stock), priceUsd: amount, screenshots: photos, deliveryMode, deliveryEta: deliveryTime, privateNote: deliveryMode === "instant" ? privateNote : "", deliveryMethod: deliveryMode === "instant" ? "Instant delivery" : "Manual delivery" };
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
    <aside className="rounded-2xl border border-white/10 bg-[#171a21] p-4 lg:sticky lg:top-24">
      <h2 className="text-sm font-bold text-white">Payout summary</h2>
      <p className="mt-2 text-xs text-[#8b98a5]">{categories.find((item) => item.id === mode)?.label} · {selected?.name} · {mode === "currency" ? server : region}</p>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between text-[#c5ced6]"><dt>Listing price</dt><dd>${Number.isFinite(amount) ? amount.toFixed(2) : "0.00"}</dd></div>
        <div className="flex justify-between text-[#c5ced6]"><dt>Marketplace fee ({feePercent(keepRate)}%)</dt><dd>−${fee.toFixed(2)}</dd></div>
        <div className="flex items-end justify-between border-t border-white/10 pt-3"><dt className="font-bold text-white">You keep</dt><dd className="text-2xl font-extrabold text-[#22d3ee]">${keep.toFixed(2)}</dd></div>
      </dl>
      <p className="mt-4 rounded-xl bg-[#0f1115] px-3 py-2 text-xs leading-5 text-[#c5ced6]">Drops to {feePercent(PAYOUT.seller.topKeep)}% after {PAYOUT.seller.topMinSales} sales in a category with a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating. Tips are yours in full.</p>
      <p className="mt-2 rounded-xl bg-[#0f1115] px-3 py-2 text-xs leading-5 text-[#c5ced6]">{hold}</p>
      <p className="mt-3 text-xs text-[#8b98a5]">Buyers also pay a 2% handling fee (min $0.50). This does not come out of your payout.</p>
    </aside>
  );

  return (
    <form onSubmit={publish} className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 pb-28">
      <Link href="/seller" className="text-sm font-semibold text-[#c5ced6]">← Back to Seller Desk</Link>
      <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">{editing ? "Edit listing" : "New Listing"}</h1>
      <p className="mt-2 text-sm text-[#c5ced6]">Pick a category and game, add your details, set a price. Your listing goes live straight away.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <h2 className="text-sm font-bold text-white">1. Category & game</h2>
            <p className="mt-3 text-xs font-semibold text-[#8b98a5]">Category</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {categories.map((item) => {
                const Icon = item.icon;
                const on = mode === item.id;
                return (
                  <button key={item.id} type="button" onClick={() => setMode(item.id)} className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold ${on ? "border-[#22d3ee] bg-[#134e4a] text-white" : "border-white/10 text-[#c5ced6]"}`}>
                    <Icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>
            <label className="mt-4 block text-xs font-semibold text-[#8b98a5]">Game
              <button type="button" onClick={() => setOpen((value) => !value)} className="mt-2 flex h-11 w-full items-center gap-2 rounded-xl border border-white/10 bg-[#0f1115] px-3 text-left text-sm text-white">
                {artFor(gameSlug) ? <img src={artFor(gameSlug)} alt="" className="size-6 rounded object-cover" /> : null}
                {selected?.name ?? "Choose a game"}
              </button>
            </label>
            {open ? (
              <div className="mt-2 rounded-xl border border-white/10 bg-[#0f1115] p-2">
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games" className="h-10 w-full rounded-lg border border-white/10 bg-[#171a21] px-3 text-sm text-white" />
                <ul className="mt-2 max-h-48 overflow-y-auto">
                  {matches.map((game) => (
                    <li key={game.slug}>
                      <button type="button" onClick={() => { setGameSlug(game.slug); setOpen(false); setQuery(""); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-white hover:bg-white/5">
                        <img src={artFor(game.slug)} alt="" className="size-6 rounded object-cover" />
                        {game.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="mt-2 text-xs text-[#8b98a5]">Can&apos;t find your game? <Link href={`/contact?notes=${encodeURIComponent("I want to sell a game that is not listed yet.")}`} className="font-semibold text-[#22d3ee]">Request a game</Link></p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <h2 className="text-sm font-bold text-white">2. Listing details</h2>
            {mode !== "currency" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Title
                <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
              </label>
            ) : null}
            {mode !== "currency" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Description
                <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={4} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 py-2 text-sm text-white" />
              </label>
            ) : null}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {mode === "account" ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Platform
                  <select value={platform} onChange={(event) => setPlatform(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white">{platforms.map((item) => <option key={item}>{item}</option>)}</select>
                </label>
              ) : null}
              {mode === "account" || mode === "session" ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Region
                  <select value={region} onChange={(event) => setRegion(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white">{regions.map((item) => <option key={item}>{item}</option>)}</select>
                </label>
              ) : null}
              {mode === "currency" || mode === "boost" || mode === "account" ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Server
                  <select value={server} onChange={(event) => setServer(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white">{serversFor(gameSlug).map((item) => <option key={item}>{item}</option>)}</select>
                </label>
              ) : null}
              {mode === "currency" && factions.length > 0 ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Faction
                  <select value={faction} onChange={(event) => setFaction(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white">{factions.map((item) => <option key={item}>{item}</option>)}</select>
                </label>
              ) : null}
              {mode === "boost" ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Service
                  <input value={service} onChange={(event) => setService(event.target.value)} placeholder="Rank boost, placements, wins" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
                </label>
              ) : null}
              {mode === "session" ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Language
                  <input value={language} onChange={(event) => setLanguage(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
                </label>
              ) : null}
            </div>
            {mode === "account" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Highlights
                <input value={highlights} onChange={(event) => setHighlights(event.target.value)} placeholder="Optional account highlights" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
              </label>
            ) : null}
            {mode === "boost" ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[#8b98a5]">Current rank
                  <select value={currentRank} onChange={(event) => setCurrentRank(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white"><option value="">Optional</option>{ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}</select>
                </label>
                <label className="text-xs font-semibold text-[#8b98a5]">Target rank
                  <select value={targetRank} onChange={(event) => setTargetRank(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white"><option value="">Optional</option>{ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}</select>
                </label>
              </div>
            ) : null}
            {mode === "session" ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[#8b98a5]">Experience
                  <input value={experience} onChange={(event) => setExperience(event.target.value)} placeholder="Rank or coaching experience" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
                </label>
                <label className="text-xs font-semibold text-[#8b98a5]">Availability
                  <input value={availability} onChange={(event) => setAvailability(event.target.value)} placeholder="Evenings, weekends" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
                </label>
              </div>
            ) : null}
            {mode === "currency" ? (
              <fieldset className="mt-3 text-xs font-semibold text-[#8b98a5]">
                <legend>Delivery methods</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {["Trade", "Mail", "Face to face", "Guild bank"].map((method) => (
                    <label key={method} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-white">
                      <input type="checkbox" checked={methods.includes(method)} onChange={() => setMethods((current) => current.includes(method) ? current.filter((item) => item !== method) : [...current, method])} />
                      {method}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <div className="mt-4">
              <p className="text-xs font-semibold text-[#8b98a5]">Photos (optional, up to 5)</p>
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => { event.preventDefault(); void addPhotos(event.dataTransfer.files); }}
                className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#0f1115] px-3 py-6 text-center text-sm text-[#c5ced6]"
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

          <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
            <h2 className="text-sm font-bold text-white">3. Pricing & delivery</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#8b98a5]">{mode === "currency" ? "Price per unit" : mode === "session" ? "Hourly price" : "Price"}
                <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
              </label>
              <label className="text-xs font-semibold text-[#8b98a5]">Stock
                <input value={stock} onChange={(event) => setStock(event.target.value)} inputMode="numeric" required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
              </label>
              {mode === "currency" ? (
                <label className="text-xs font-semibold text-[#8b98a5]">Minimum order
                  <input value={minOrder} onChange={(event) => setMinOrder(event.target.value)} inputMode="numeric" required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white" />
                </label>
              ) : null}
            </div>
            <p className="mt-3 text-sm font-semibold text-[#22d3ee] lg:hidden">You keep ${keep.toFixed(2)} after the {feePercent(keepRate)}% fee. {hold}</p>
            {mode === "currency" ? (
              <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">Delivery time
                <select value={deliveryTime} onChange={(event) => setDeliveryTime(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-sm text-white">{times.map((item) => <option key={item}>{item}</option>)}</select>
              </label>
            ) : (
              <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-[#8b98a5]">Delivery mode</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className={`rounded-xl border p-3 text-sm ${deliveryMode === "manual" ? "border-[#22d3ee]" : "border-white/10"}`}>
                    <span className="flex items-center gap-2 font-semibold text-white"><input type="radio" name="delivery" checked={deliveryMode === "manual"} onChange={() => setDeliveryMode("manual")} /> Manual delivery</span>
                    <span className="mt-1 block text-xs text-[#8b98a5]">You hand the order over after the buyer pays.</span>
                    {deliveryMode === "manual" ? <select value={deliveryTime} onChange={(event) => setDeliveryTime(event.target.value)} className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-[#0f1115] px-2 text-xs text-white">{times.map((item) => <option key={item}>{item}</option>)}</select> : null}
                  </label>
                  <label className={`rounded-xl border p-3 text-sm ${deliveryMode === "instant" ? "border-[#22d3ee]" : "border-white/10"}`}>
                    <span className="flex items-center gap-2 font-semibold text-white"><input type="radio" name="delivery" checked={deliveryMode === "instant"} onChange={() => setDeliveryMode("instant")} /> Instant delivery</span>
                    <span className="mt-1 block text-xs text-[#8b98a5]">Details stay private until the buyer has paid.</span>
                  </label>
                </div>
                {deliveryMode === "instant" ? <textarea value={privateNote} onChange={(event) => setPrivateNote(event.target.value)} rows={3} placeholder="Private delivery details" className="mt-3 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 py-2 text-sm text-white" /> : null}
              </fieldset>
            )}
            <div className="mt-4 lg:hidden">{summary}</div>
          </section>
          {error ? <p className="text-sm text-amber-300">{error}</p> : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Link href="/seller" className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Cancel</Link>
            <button type="submit" disabled={sending || uploading} className="h-11 rounded-xl bg-[#22d3ee] px-5 text-sm font-bold text-[#041316]">{sending ? "Publishing…" : "Publish Listing"}</button>
          </div>
        </div>
        <div className="hidden lg:block">{summary}</div>
      </div>
    </form>
  );
}
