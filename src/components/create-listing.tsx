"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { games as siteGames, ladders } from "@/lib/catalog";
import { getCurrency } from "@/lib/currency-market";
import { PAYOUT, keepPercent } from "@/lib/marketplace-config";
import { realArt } from "@/lib/real-art";

export type ListingMode = "currency" | "account" | "session" | "boost";

export type ListingDraft = {
  id: string;
  mode: ListingMode;
  gameSlug: string;
  title?: string;
  description?: string;
  priceUsd?: number;
  server?: string;
  faction?: string;
  rateUsd?: number;
  stock?: number;
  minOrder?: number;
  deliveryMethod?: string;
  deliveryTime?: string;
  rank?: string;
  region?: string;
  platform?: string;
  highlights?: string;
  skins?: string;
  agents?: string;
  screenshots?: string[];
  deliveryMode?: "manual" | "instant";
  deliveryEta?: string;
  privateNote?: string;
  currentRank?: string;
  targetRank?: string;
  service?: string;
  eta?: string;
  language?: string;
  availability?: string;
};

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

const shooterSlugs = new Set(["valorant", "counter-strike-2", "apex-legends", "call-of-duty", "overwatch-2", "marvel-rivals", "rainbow-six-siege", "the-finals", "escape-from-tarkov"]);

function ranksFor(slug: string) {
  const key = rankKey[slug];
  return (key && ladders[key]) || ["Unranked", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master"];
}

function artFor(slug: string) {
  return realArt(slug).hero?.path ?? "/art/real/valorant-hero.jpg";
}

function serversFor(slug: string) {
  const known = getCurrency(slug);
  if (known && known.servers.length > 0) return known.servers.map((item) => item.label);
  return genericServers;
}

function factionsFor(slug: string) {
  const known = getCurrency(slug);
  if (known?.factions && known.factions.length > 0) return known.factions.map((item) => item.label);
  if (slug.includes("warcraft") || slug === "wow-classic" || slug === "wow-forever") return ["Alliance", "Horde"];
  return [];
}

function isShooter(slug: string) {
  const game = siteGames.find((item) => item.slug === slug);
  return shooterSlugs.has(slug) || /shooter|fps/i.test(game?.genre ?? "");
}

const categories: Array<{ id: ListingMode; label: string }> = [
  { id: "boost", label: "Boosting" },
  { id: "account", label: "Accounts" },
  { id: "currency", label: "Currency" },
  { id: "session", label: "Coaching" },
];

export function CreateListing({
  mode,
  draft,
  onCategory,
  onClose,
  onSaved,
  onError,
}: {
  mode: ListingMode;
  draft?: ListingDraft | null;
  onCategory: (mode: ListingMode) => void;
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const firstGame = draft?.gameSlug || siteGames[0]?.slug || "";
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(!draft);
  const [gameSlug, setGameSlug] = useState(firstGame);
  const [server, setServer] = useState(draft?.server || serversFor(firstGame)[0] || "NA");
  const [faction, setFaction] = useState(draft?.faction || factionsFor(firstGame)[0] || "");
  const [rate, setRate] = useState(draft?.rateUsd ? String(draft.rateUsd) : "");
  const [stock, setStock] = useState(draft?.stock ? String(draft.stock) : "1");
  const [minOrder, setMinOrder] = useState(draft?.minOrder ? String(draft.minOrder) : "1");
  const [delivery, setDelivery] = useState<string[]>(draft?.deliveryMethod ? draft.deliveryMethod.split(", ").filter(Boolean) : ["Trade"]);
  const [deliveryTime, setDeliveryTime] = useState(draft?.deliveryTime || "15 min");
  const [title, setTitle] = useState(draft?.title || "");
  const [description, setDescription] = useState(draft?.description || "");
  const [rank, setRank] = useState(draft?.rank || ranksFor(firstGame)[0] || "Unranked");
  const [region, setRegion] = useState(draft?.region || "NA");
  const [platform, setPlatform] = useState(draft?.platform || "PC");
  const [highlights, setHighlights] = useState(draft?.highlights || "");
  const [skins, setSkins] = useState(draft?.skins || "");
  const [agents, setAgents] = useState(draft?.agents || "");
  const [shots, setShots] = useState<string[]>(draft?.screenshots?.length ? draft.screenshots : [""]);
  const [deliveryMode, setDeliveryMode] = useState<"manual" | "instant">(draft?.deliveryMode || "manual");
  const [deliveryEta, setDeliveryEta] = useState(draft?.deliveryEta || "15 min");
  const [privateNote, setPrivateNote] = useState(draft?.privateNote || "");
  const [price, setPrice] = useState(draft?.priceUsd ? String(draft.priceUsd) : "");
  const [currentRank, setCurrentRank] = useState(draft?.currentRank || "");
  const [targetRank, setTargetRank] = useState(draft?.targetRank || "");
  const [serviceName, setServiceName] = useState(draft?.service || "");
  const [eta, setEta] = useState(draft?.eta || "");
  const [language, setLanguage] = useState(draft?.language || "English");
  const [availability, setAvailability] = useState(draft?.availability || "");
  const skipped = useRef(Boolean(draft));

  useEffect(() => {
    if (skipped.current) {
      skipped.current = false;
      return;
    }
    setServer(serversFor(gameSlug)[0] || "NA");
    setFaction(factionsFor(gameSlug)[0] || "");
    setRank(ranksFor(gameSlug)[0] || "Unranked");
  }, [gameSlug]);

  const choices = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return siteGames
      .map((item) => ({ slug: item.slug, name: item.name, art: artFor(item.slug) }))
      .filter((item) => !needle || item.name.toLowerCase().includes(needle));
  }, [query]);
  const selected = siteGames.find((item) => item.slug === gameSlug);
  const factions = factionsFor(gameSlug);
  const servers = serversFor(gameSlug);
  const amount = Number(mode === "currency" ? rate : price);
  const fee = Number.isFinite(amount) && amount > 0 ? amount * (1 - PAYOUT.seller.keep) : 0;
  const keep = Number.isFinite(amount) && amount > 0 ? amount * PAYOUT.seller.keep : 0;
  const requestHref = `/contact?notes=${encodeURIComponent("I want to sell a game that is not listed yet.")}`;

  function toggleDelivery(method: string) {
    setDelivery((current) => (current.includes(method) ? current.filter((item) => item !== method) : [...current, method]));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const screenshots = shots.map((item) => item.trim()).filter((item) => item.startsWith("https://")).slice(0, 5);
    const payload =
      mode === "boost"
        ? { action: "save-boost", id: draft?.id, gameSlug, title, description, priceUsd: Number(price), server, currentRank, targetRank, service: serviceName, eta }
        : mode === "session"
          ? { action: "save-listing", id: draft?.id, gameSlug, title, description, priceUsd: Number(price), region, language, rank, availability }
          : mode === "account"
            ? {
                action: "save-account",
                id: draft?.id,
                gameSlug,
                title,
                description,
                rank,
                region,
                platform,
                server,
                highlights,
                skins: isShooter(gameSlug) ? skins : "",
                agents: isShooter(gameSlug) ? agents : "",
                screenshots,
                stock: Number(stock),
                priceUsd: Number(price),
                deliveryMode,
                deliveryEta,
                privateNote,
                deliveryMethod: deliveryMode === "instant" ? "Instant delivery" : "Manual delivery",
              }
            : {
                action: "save-listing",
                id: draft?.id,
                gameSlug,
                server,
                faction: factions.length ? faction : "",
                rateUsd: Number(rate),
                stock: Number(stock),
                minOrder: Number(minOrder),
                deliveryMethod: delivery.join(", "),
                deliveryTime,
              };
    const response = await fetch(mode === "session" ? "/api/coaching" : "/api/marketplace", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (!response.ok) {
      onError(body.error ?? "Could not post the listing.");
      return;
    }
    onSaved();
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-3xl border border-white/10 bg-[#12151b] p-4 sm:p-5">
      <h2 className="text-2xl font-extrabold text-white sm:text-3xl">{draft ? "Edit listing" : mode === "session" ? "Create session" : "Create listing"}</h2>
      <p className="mt-2 text-sm text-[#c5ced6]">Pick a category and a game, then fill in what you are selling.</p>
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#171a21] p-1 sm:grid-cols-4">
        {categories.map((item) => (
          <button key={item.id} type="button" onClick={() => onCategory(item.id)} className={`h-10 rounded-lg text-sm font-semibold ${mode === item.id ? "bg-[#22d3ee] text-[#041316]" : "text-[#c5ced6]"}`}>
            {item.label}
          </button>
        ))}
      </div>
      <label className="mt-4 block text-sm font-semibold text-white">
        Game
        <button type="button" onClick={() => setOpen((value) => !value)} className="mt-2 flex w-full items-center gap-3 rounded-xl border border-[#22d3ee] bg-[#0f1115] px-3 py-2 text-left">
          <img src={artFor(gameSlug)} alt="" className="size-10 rounded-lg object-cover" />
          <span className="text-white">{selected?.name ?? "Choose a game"}</span>
        </button>
      </label>
      {open ? (
        <div className="mt-2 rounded-xl border border-white/10 bg-[#0f1115] p-2">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search 73 games" className="h-10 w-full rounded-lg border border-white/10 bg-[#171a21] px-3 text-sm text-white" />
          <ul className="mt-2 max-h-48 overflow-y-auto">
            {choices.map((item) => (
              <li key={item.slug}>
                <button
                  type="button"
                  onClick={() => {
                    setGameSlug(item.slug);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-white hover:bg-[#171a21]"
                >
                  <img src={item.art} alt="" className="size-8 rounded object-cover" />
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
          <Link href={requestHref} className="mt-2 block px-2 py-2 text-sm font-semibold text-[#22d3ee]">
            Request a game
          </Link>
        </div>
      ) : null}

      {mode === "currency" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-[#c5ced6]">Server / region
            <select value={server} onChange={(event) => setServer(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
              {servers.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          {factions.length > 0 ? (
            <label className="text-sm text-[#c5ced6]">Faction
              <select value={faction} onChange={(event) => setFaction(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {factions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          ) : null}
          <label className="text-sm text-[#c5ced6]">Price per unit (USD)
            <input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <label className="text-sm text-[#c5ced6]">Stock
            <input value={stock} onChange={(event) => setStock(event.target.value)} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <label className="text-sm text-[#c5ced6]">Minimum order
            <input value={minOrder} onChange={(event) => setMinOrder(event.target.value)} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <label className="text-sm text-[#c5ced6]">Delivery time
            <input value={deliveryTime} onChange={(event) => setDeliveryTime(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <fieldset className="text-sm text-[#c5ced6] sm:col-span-2">
            <legend>Delivery methods</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {["Trade", "Mail", "Face to face", "Guild bank"].map((method) => (
                <label key={method} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-white">
                  <input type="checkbox" checked={delivery.includes(method)} onChange={() => toggleDelivery(method)} />
                  {method}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      ) : null}

      {mode === "account" ? (
        <div className="mt-4 grid gap-3">
          <label className="text-sm text-[#c5ced6]">Title
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <label className="text-sm text-[#c5ced6]">Description
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={4} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 py-2 text-white" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-[#c5ced6]">Platform
              <select value={platform} onChange={(event) => setPlatform(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {["PC", "PlayStation", "Xbox", "Nintendo Switch", "Mobile"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Region
              <select value={region} onChange={(event) => setRegion(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {["NA", "EU", "OCE", "Asia", "Global"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Server
              <select value={server} onChange={(event) => setServer(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {servers.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Rank
              <select value={rank} onChange={(event) => setRank(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Stock
              <input value={stock} onChange={(event) => setStock(event.target.value)} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="text-sm text-[#c5ced6]">Price (USD)
              <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
          </div>
          <label className="text-sm text-[#c5ced6]">Highlights
            <input value={highlights} onChange={(event) => setHighlights(event.target.value)} placeholder={isShooter(gameSlug) ? "Optional skins, agents, or loadout notes" : "Optional account highlights"} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
          </label>
          {isShooter(gameSlug) ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-[#c5ced6]">Skins
                <input value={skins} onChange={(event) => setSkins(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
              </label>
              <label className="text-sm text-[#c5ced6]">Agents
                <input value={agents} onChange={(event) => setAgents(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
              </label>
            </div>
          ) : null}
          <fieldset className="text-sm text-[#c5ced6]">
            <legend>Screenshots (https links, up to 5)</legend>
            <div className="mt-2 grid gap-2">
              {shots.map((shot, index) => (
                <input key={index} value={shot} onChange={(event) => setShots((current) => current.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))} placeholder="https://" className="h-11 rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
              ))}
              {shots.length < 5 ? (
                <button type="button" onClick={() => setShots((current) => [...current, ""])} className="h-10 rounded-xl border border-white/10 text-sm font-semibold text-white">
                  Add image link
                </button>
              ) : null}
            </div>
          </fieldset>
          <fieldset className="text-sm text-[#c5ced6]">
            <legend>Delivery</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["manual", "instant"] as const).map((item) => (
                <label key={item} className={`rounded-lg border px-3 py-2 ${deliveryMode === item ? "border-[#22d3ee] text-white" : "border-white/10 text-[#c5ced6]"}`}>
                  <input type="radio" name="delivery-mode" className="mr-2" checked={deliveryMode === item} onChange={() => setDeliveryMode(item)} />
                  {item === "manual" ? "Manual delivery" : "Instant delivery"}
                </label>
              ))}
            </div>
          </fieldset>
          {deliveryMode === "manual" ? (
            <label className="text-sm text-[#c5ced6]">Delivery time
              <input value={deliveryEta} onChange={(event) => setDeliveryEta(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
            </label>
          ) : null}
          <label className="text-sm text-[#c5ced6]">Delivery details, private until purchase
            <textarea value={privateNote} onChange={(event) => setPrivateNote(event.target.value)} maxLength={2000} rows={3} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 py-2 text-white" />
          </label>
        </div>
      ) : null}

      {mode === "boost" ? (
        <div className="mt-4 grid gap-3">
          <label className="text-sm text-[#c5ced6]">Title
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <label className="text-sm text-[#c5ced6]">What you offer
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={4} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 py-2 text-white" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-[#c5ced6]">Server / region
              <select value={server} onChange={(event) => setServer(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {servers.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Service
              <input value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Rank boost, placements, wins" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="text-sm text-[#c5ced6]">Current rank
              <select value={currentRank} onChange={(event) => setCurrentRank(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                <option value="">Optional</option>
                {ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Target rank
              <select value={targetRank} onChange={(event) => setTargetRank(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                <option value="">Optional</option>
                {ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">ETA
              <input value={eta} onChange={(event) => setEta(event.target.value)} placeholder="1–2 days" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
            </label>
            <label className="text-sm text-[#c5ced6]">Price (USD)
              <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
          </div>
        </div>
      ) : null}

      {mode === "session" ? (
        <div className="mt-4 grid gap-3">
          <label className="text-sm text-[#c5ced6]">Title
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
          </label>
          <label className="text-sm text-[#c5ced6]">Description
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={4} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 py-2 text-white" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-[#c5ced6]">Price per hour (USD)
              <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" required />
            </label>
            <label className="text-sm text-[#c5ced6]">Region
              <select value={region} onChange={(event) => setRegion(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {["NA", "EU", "OCE", "Asia", "Global"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm text-[#c5ced6]">Language
              <input value={language} onChange={(event) => setLanguage(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
            </label>
            <label className="text-sm text-[#c5ced6]">Rank / experience
              <select value={rank} onChange={(event) => setRank(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white">
                {ranksFor(gameSlug).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <label className="text-sm text-[#c5ced6]">Availability
            <input value={availability} onChange={(event) => setAvailability(event.target.value)} placeholder="Evenings, weekends" className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0f1115] px-3 text-white" />
          </label>
        </div>
      ) : null}

      <p className="mt-4 text-xs leading-5 text-[#8b98a5]">
        {amount > 0 ? `On $${amount.toFixed(2)}, the site fee is ${100 - keepPercent(PAYOUT.seller.keep)}% ($${fee.toFixed(2)}) and you receive ${keepPercent(PAYOUT.seller.keep)}% ($${keep.toFixed(2)}). ` : null}
        After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating, the fee drops to {100 - keepPercent(PAYOUT.seller.topKeep)}%.
        {mode === "account"
          ? " Account sales stay pending for 7 days after the buyer confirms."
          : " Boosting, currency, and coaching release when the buyer confirms, or 24 hours after delivery."}
        {" "}Posting has no fee. Tips are yours in full.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className="h-11 rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">{draft ? "Save changes" : "Post listing"}</button>
        <button type="button" onClick={onClose} className="h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Cancel</button>
      </div>
    </form>
  );
}
