"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  CircleCheck,
  Clock,
  Coins,
  Flag,
  Gamepad2,
  Gift,
  Globe,
  Hash,
  Languages,
  Layers,
  ListChecks,
  ListOrdered,
  MapPin,
  Monitor,
  Package,
  ScrollText,
  Server,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Swords,
  Tag,
  Trophy,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { CoachingOffer } from "@/components/coaching-offer";
import { Price } from "@/components/price";
import { RankSlider } from "@/components/rank-slider";
import { WatchLivePill } from "@/components/watch-live";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { usdToAud } from "@/lib/currency";
import { sellerMessageHref } from "@/lib/message-link";
import type { MarketOffer } from "@/lib/buyer-market";
import type { RaidRun } from "@/lib/game-schemas";
import { APEX_RP_BLOCK, APEX_RP_MIN } from "@/lib/rank-ladders";
import { priceRankSelection } from "@/lib/rank-price";

const kindBadge: Record<MarketOffer["kind"], string> = {
  boosting: "BOOSTING",
  accounts: "ACCOUNTS",
  currency: "CURRENCY",
  coaching: "COACHING",
};

export function OfferDetail({ kind, id }: { kind: string; id: string }) {
  const [offer, setOffer] = useState<MarketOffer | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/market?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`)
      .then(async (response) => {
        const body = await response.json();
        if (!cancelled) setOffer(response.ok ? body.offer : null);
      })
      .catch(() => {
        if (!cancelled) setOffer(null);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, id]);

  if (offer === undefined) return <p className="site-shell py-10 text-sm text-[#c5ced6]">Loading offer…</p>;
  if (!offer) return <p className="site-shell py-10 text-sm text-[#c5ced6]">That offer is not available.</p>;
  if (offer.kind === "coaching" && offer.coaching) return <CoachingOffer offer={offer} />;

  return <OfferView offer={offer} />;
}

function OfferView({ offer }: { offer: MarketOffer }) {
  const runs = offer.raidRuns ?? [];
  const [raidRunId, setRaidRunId] = useState(runs[0]?.id ?? "");
  const selectedRun = runs.find((run) => run.id === raidRunId) ?? runs[0];
  const fields = populatedFields(offer.fields);
  const chips = heroChips(offer, fields);

  useEffect(() => {
    if (!raidRunId && runs[0]) setRaidRunId(runs[0].id);
  }, [raidRunId, runs]);

  return (
    <article className="bg-[#0b0d14] text-[#f8fafc]">
      <section className="relative isolate min-h-[280px] overflow-hidden">
        <Image src={offer.art} alt="" fill sizes="100vw" priority className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0d14] via-[#0b0d14]/80 to-[#0b0d14]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d14] via-transparent to-[#0b0d14]/40" />
        <div className="site-shell relative flex flex-col gap-5 py-8 lg:flex-row lg:items-start lg:justify-between lg:py-10">
          <div className="min-w-0 max-w-3xl">
            <p className="text-sm text-[#c5ced6]">
              <Link href="/games" className="text-[#c4b5fd]">
                Games
              </Link>
              <span aria-hidden="true"> / </span>
              <Link href={`/games/${offer.gameSlug}`} className="text-[#c4b5fd]">
                {offer.gameName}
              </Link>
              <span aria-hidden="true"> / </span>
              <span className="text-[#f8fafc]">{offer.title}</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <p className="inline-flex rounded-full border border-[#c4b5fd]/40 bg-[rgba(139,92,246,0.14)] px-2.5 py-1 text-[11px] font-bold tracking-[0.16em] text-[#c4b5fd]">
                {kindBadge[offer.kind]}
              </p>
              {offer.streamLive ? <WatchLivePill /> : null}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#f8fafc] sm:text-4xl">{offer.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#c5ced6]">{summaryLine(offer)}</p>
            {chips.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <li key={chip} className="rounded-full border border-white/10 bg-[rgba(255,255,255,0.045)]/80 px-2.5 py-1 text-xs font-semibold text-[#f8fafc]">
                    {chip}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {offer.seller ? <SellerCard seller={offer.seller} kind={offer.kind} listingId={offer.id} /> : null}
        </div>
      </section>

      <div className="site-shell grid gap-4 py-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(280px,1fr)] lg:items-start">
        <div className="space-y-4">
          {runs.length > 0 ? <RaidSchedule runs={runs} selectedId={selectedRun?.id ?? ""} onSelect={setRaidRunId} /> : null}
          {fields.length > 0 ? <SpecGrid fields={fields} /> : null}
          <DescriptionCard offer={offer} />
          <IncludedFold offer={offer} fields={fields} />
          {offer.screenshots && offer.screenshots.length > 0 ? (
            <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
              <h2 className="text-sm font-bold text-[#f8fafc]">Screenshots</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {offer.screenshots.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-white/10">
                    <img src={src} alt="" className="h-24 w-full object-cover" />
                  </a>
                ))}
              </div>
            </section>
          ) : null}
          <HowItWorks kind={offer.kind} />
          <ProtectionStrip kind={offer.kind} />
        </div>
        <div className="space-y-3 lg:sticky lg:top-24">
          <BuyPanel offer={offer} selectedRun={selectedRun} onSelectRun={setRaidRunId} />
          <TrustCard kind={offer.kind} />
        </div>
      </div>
    </article>
  );
}

function SellerCard({ seller, kind, listingId }: { seller: NonNullable<MarketOffer["seller"]>; kind: string; listingId: string }) {
  const initials = seller.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const rating = seller.positiveLabel?.replace(" positive", "") ?? null;
  const stats = seller.completed > 0 || rating ? `★ ${rating ?? "New"} · ${seller.completed} orders` : "New seller · 0 orders";
  const online = seller.presence === "online";

  return (
    <aside className="w-full shrink-0 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)]/85 p-4 backdrop-blur-md lg:w-[300px]">
      <div className="flex items-center gap-3">
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-[#ffffff]">
          {initials || "S"}
          <span className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[rgba(255,255,255,0.045)] ${online ? "bg-emerald-400" : seller.presence === "away" ? "bg-amber-400" : "bg-[#8b98a5]"}`} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-bold text-[#f8fafc]">{seller.name}</p>
            {seller.completed >= 100 ? <span className="rounded-full bg-[rgba(139,92,246,0.14)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#c4b5fd] uppercase">Top seller</span> : null}
          </div>
          <p className="mt-0.5 text-xs text-[#c5ced6]">{stats}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link href={sellerMessageHref(seller.id, { kind, id: listingId })} className="flex h-9 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-xs font-bold text-[#ffffff]">
          Message
        </Link>
        <Link href={`/sellers/${seller.id}`} className="flex h-9 items-center justify-center rounded-lg border border-white/15 text-xs font-bold text-[#f8fafc]">
          Profile
        </Link>
      </div>
    </aside>
  );
}

function RaidSchedule({ runs, selectedId, onSelect }: { runs: RaidRun[]; selectedId: string; onSelect: (id: string) => void }) {
  const zone = useLocalZone();
  const [day, setDay] = useState("");
  const [difficulty, setDifficulty] = useState("All");
  const [loot, setLoot] = useState("All");

  const days = useMemo(() => groupDays(runs, zone), [runs, zone]);
  const difficulties = useMemo(() => unique(runs.map((run) => run.difficulty)), [runs]);
  const lootTypes = useMemo(() => unique(runs.map((run) => run.lootType)), [runs]);
  const activeDay = days.some((item) => item.key === day) ? day : (days[0]?.key ?? "");
  const dayRuns = runs.filter((run) => localParts(run.startUtc, zone).dayKey === activeDay && (difficulty === "All" || run.difficulty === difficulty) && (loot === "All" || run.lootType === loot));
  const morning = dayRuns.filter((run) => localParts(run.startUtc, zone).hour < 17).sort(byStart);
  const evening = dayRuns.filter((run) => localParts(run.startUtc, zone).hour >= 17).sort(byStart);

  useEffect(() => {
    if (!activeDay) return;
    const visible = runs.filter((run) => localParts(run.startUtc, zone).dayKey === activeDay && (difficulty === "All" || run.difficulty === difficulty) && (loot === "All" || run.lootType === loot));
    if (visible.length > 0 && !visible.some((run) => run.id === selectedId)) onSelect(visible[0].id);
  }, [activeDay, difficulty, loot, onSelect, runs, selectedId, zone]);

  return (
    <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-extrabold text-[#f8fafc]">Raid schedule</h2>
        <p className="text-xs text-[#94a3b8]">Times shown in {zone}</p>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {days.map((item) => {
          const active = item.key === activeDay;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setDay(item.key)}
              className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs font-bold ${active ? "border-[#c4b5fd] bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border-white/10 bg-[rgba(255,255,255,0.04)] text-[#c5ced6]"}`}
            >
              {item.label} · {item.count} {item.count === 1 ? "run" : "runs"}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <FilterPill label="All" active={difficulty === "All" && loot === "All"} onClick={() => { setDifficulty("All"); setLoot("All"); }} />
        {difficulties.map((item) => (
          <FilterPill key={`d-${item}`} label={item} active={difficulty === item} onClick={() => setDifficulty(item)} />
        ))}
        {lootTypes.map((item) => (
          <FilterPill key={`l-${item}`} label={item} active={loot === item} onClick={() => setLoot(item)} />
        ))}
      </div>
      {morning.length > 0 ? <SlotGroup title="Morning & Afternoon" runs={morning} zone={zone} selectedId={selectedId} onSelect={onSelect} /> : null}
      {evening.length > 0 ? <SlotGroup title="Evening & Night" runs={evening} zone={zone} selectedId={selectedId} onSelect={onSelect} /> : null}
      {dayRuns.length === 0 ? <p className="mt-4 text-sm text-[#c5ced6]">No runs match these filters on this day.</p> : null}
    </section>
  );
}

function SlotGroup({ title, runs, zone, selectedId, onSelect }: { title: string; runs: RaidRun[]; zone: string; selectedId: string; onSelect: (id: string) => void }) {
  return (
    <div className="mt-4">
      <h3 className="text-xs font-bold tracking-wide text-[#94a3b8] uppercase">{title}</h3>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {runs.map((run) => {
          const selected = run.id === selectedId;
          const when = localParts(run.startUtc, zone);
          return (
            <button
              key={run.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(run.id)}
              className={`rounded-xl border px-3 py-3 text-left ${selected ? "border-[#c4b5fd] bg-[rgba(139,92,246,0.14)] ring-2 ring-[#c4b5fd]" : "border-white/10 bg-[rgba(255,255,255,0.04)]"}`}
            >
              <span className="block text-base font-extrabold text-[#f8fafc]">{when.timeLabel}</span>
              <span className="mt-1 inline-flex rounded-full border border-white/10 px-2 py-0.5 text-[11px] font-semibold text-[#c5ced6]">
                {run.difficulty} · {run.lootType}
              </span>
              <span className="mt-2 flex items-center justify-between text-xs text-[#c5ced6]">
                <span>
                  {run.openSlots} open {run.openSlots === 1 ? "slot" : "slots"}
                </span>
                <span className="font-bold text-[#f8fafc]">
                  <Price usd={run.pricePerSlotUsd} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-2.5 py-1 text-xs font-bold ${active ? "border-[#c4b5fd] bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border-white/10 text-[#c5ced6]"}`}>
      {label}
    </button>
  );
}

function SpecGrid({ fields }: { fields: { label: string; value: string }[] }) {
  const lastRowStart = fields.length - (fields.length % 2 === 0 ? 2 : 1);
  return (
    <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4 sm:p-5">
      <h2 className="text-lg font-extrabold text-[#f8fafc]">Specifications</h2>
      <dl className="mt-2 grid md:grid-cols-2 md:gap-x-10">
        {fields.map((field, index) => {
          const Icon = specIcon(field.label);
          const lastOnPhone = index === fields.length - 1;
          const lastOnDesktop = index >= lastRowStart;
          return (
            <div
              key={`${field.label}-${field.value}`}
              className={`flex items-center gap-3 py-3 ${lastOnPhone ? "" : "border-b border-white/10"} ${lastOnDesktop ? "md:border-b-0" : "md:border-b md:border-white/10"}`}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[rgba(139,92,246,0.16)] text-[#c4b5fd]">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <dt className="min-w-0 flex-1 text-sm text-[#94a3b8]">{field.label}</dt>
              <dd className="max-w-[58%] text-right text-sm font-bold text-[#f8fafc]">{field.value}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

function DescriptionCard({ offer }: { offer: MarketOffer }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      <h2 className="text-lg font-extrabold text-[#f8fafc]">Offer description</h2>
      <p className="mt-2 text-sm leading-6 whitespace-pre-wrap text-[#c5ced6]">{offer.detail}</p>
    </section>
  );
}

function IncludedFold({ offer, fields }: { offer: MarketOffer; fields: { label: string; value: string }[] }) {
  const included = includedItems(offer, fields);
  return (
    <OfferFold id="offer-included" icon={CircleCheck} title="What's included" hint={`${included.length} ${included.length === 1 ? "item" : "items"}`}>
      <ul className="space-y-2">
        {included.map((item) => (
          <li key={item} className="flex gap-2 text-sm text-[#c5ced6]">
            <span className="mt-0.5 text-[#c4b5fd]" aria-hidden="true">
              ✓
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </OfferFold>
  );
}

function HowItWorks({ kind }: { kind: MarketOffer["kind"] }) {
  const steps = howSteps(kind);
  return (
    <OfferFold id="offer-how-it-works" icon={ListOrdered} title="How it works" hint={`${steps.length} ${steps.length === 1 ? "step" : "steps"}`}>
      <ol className="grid gap-4 md:grid-cols-3 md:gap-3">
        {steps.map((step, index) => (
          <li key={step} className="md:rounded-xl md:bg-[rgba(255,255,255,0.04)] md:px-3 md:py-3">
            <p className="text-xs font-bold text-[#c4b5fd]">{index + 1}</p>
            <p className="mt-1 text-sm font-semibold text-[#f8fafc]">{step}</p>
          </li>
        ))}
      </ol>
    </OfferFold>
  );
}

function ProtectionStrip({ kind }: { kind: MarketOffer["kind"] }) {
  const hold = kind === "accounts" ? "7-day payout hold after you confirm delivery" : "24-hour confirmation after delivery";
  return (
    <OfferFold id="offer-buyer-protection" icon={ShieldCheck} title="Buyer protection" hint="Payment held until you confirm">
      <ul className="grid gap-2 md:grid-cols-3">
        <li className="rounded-xl bg-[rgba(255,255,255,0.04)] px-3 py-2 text-sm text-[#c5ced6]">Boostersforyou holds payment until the order is confirmed</li>
        <li className="rounded-xl bg-[rgba(255,255,255,0.04)] px-3 py-2 text-sm text-[#c5ced6]">{hold}</li>
        <li className="rounded-xl bg-[rgba(255,255,255,0.04)] px-3 py-2 text-sm text-[#c5ced6]">24/7 support if something goes wrong</li>
      </ul>
    </OfferFold>
  );
}

function OfferFold({
  id,
  icon: Icon,
  title,
  hint,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[rgba(139,92,246,0.16)] text-[#c4b5fd]">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-sm font-bold text-[#f8fafc] sm:text-base">{title}</span>
          <span className="ml-2 hidden text-xs text-[#94a3b8] md:inline">{hint}</span>
        </span>
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-white/10 text-[#c5ced6]">
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </span>
      </button>
      {open ? (
        <div id={id} className="border-t border-white/10 px-4 py-4">
          {children}
        </div>
      ) : null}
    </section>
  );
}

function specIcon(label: string): LucideIcon {
  const key = label.trim().toLowerCase();
  if (key === "server" || key === "realm" || key === "world") return key === "realm" ? MapPin : key === "world" ? Globe : Layers;
  if (key === "service" || key === "format") return key === "format" ? UserRound : Tag;
  if (key === "eta" || key === "availability" || key === "delivery") return key === "delivery" ? Package : Clock;
  if (key === "region" || key === "data center") return key === "data center" ? Server : Globe;
  if (key === "faction" || key === "ruleset") return key === "ruleset" ? ScrollText : Flag;
  if (key === "play mode" || key === "platform") return key === "platform" ? Monitor : UserRound;
  if (key === "loot") return Gift;
  if (key.includes("rank") || key === "league") return Trophy;
  if (key === "stock" || key === "minimum" || key === "unit") return key === "unit" ? Coins : Hash;
  if (key === "game") return Gamepad2;
  if (key === "language") return Languages;
  if (key === "skins" || key === "agents" || key === "highlights") return Sparkles;
  if (key.includes("raid") || key.includes("carry")) return Swords;
  return ListChecks;
}

function TrustCard({ kind }: { kind: MarketOffer["kind"] }) {
  const lines =
    kind === "accounts"
      ? ["Credentials stay private until payment clears.", "You have 7 days after confirmation before the seller is paid.", "Message the seller from this page if login details need a check."]
      : kind === "currency"
        ? ["Pay only for the amount you choose.", "Confirm receipt after the in-game trade or mail.", "Unconfirmed orders release after 24 hours."]
        : kind === "coaching"
          ? ["Book a live session with this coach.", "Schedule the session in chat after checkout.", "Confirm the session, or it releases after 24 hours."]
          : ["Pick the option that matches your character.", "Coordinate the start time with your booster in chat.", "Confirm completion, or the order releases after 24 hours."];
  return (
    <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      <h2 className="text-sm font-bold text-[#f8fafc]">Before you order</h2>
      <ul className="mt-2 space-y-2">
        {lines.map((line) => (
          <li key={line} className="text-sm leading-5 text-[#c5ced6]">
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BuyPanel({ offer, selectedRun, onSelectRun }: { offer: MarketOffer; selectedRun?: RaidRun; onSelectRun: (id: string) => void }) {
  const { user } = useAuth();
  const router = useRouter();
  const cart = useCart();
  const zone = useLocalZone();
  const minQty = offer.currency?.min ?? 1;
  const maxQty = offer.currency?.stock ?? selectedRun?.openSlots ?? 1;
  const step = offer.currency?.min ?? 1;
  const [qty, setQty] = useState(minQty);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const slider = offer.rankSlider;
  const [rankMode, setRankMode] = useState<"rank" | "rp">("rank");
  const startCurrent = Math.max(0, slider?.ranks.indexOf(slider.currentRank ?? "") ?? 0);
  const startDesired = Math.max(startCurrent + 1, slider?.ranks.indexOf(slider.targetRank ?? "") ?? 1);
  const [currentIndex, setCurrentIndex] = useState(startCurrent);
  const [desiredIndex, setDesiredIndex] = useState(Math.min(slider ? slider.ranks.length - 1 : 1, startDesired));
  const [currentRp, setCurrentRp] = useState(APEX_RP_MIN);
  const [desiredRp, setDesiredRp] = useState(APEX_RP_MIN + APEX_RP_BLOCK);
  const rankPrice = slider
    ? priceRankSelection({
        gameSlug: offer.gameSlug,
        serviceType: slider.serviceType,
        rankStepPrices: slider.rankStepPrices,
        rpPricePerBlock: slider.rpPricePerBlock,
        currentRank: slider.ranks[currentIndex],
        desiredRank: slider.ranks[desiredIndex],
        currentRp,
        desiredRp,
        mode: rankMode,
      })
    : null;
  const unitPrice = selectedRun?.pricePerSlotUsd ?? offer.priceUsd ?? 0;
  const subtotal = offer.currency ? (qty / offer.currency.per) * unitPrice : selectedRun ? unitPrice * qty : rankPrice?.ok ? rankPrice.usd : unitPrice;
  const needsRun = (offer.raidRuns?.length ?? 0) > 0;

  useEffect(() => {
    setQty((value) => Math.min(Math.max(minQty, value), Math.max(minQty, maxQty)));
  }, [maxQty, minQty]);

  function cartItem() {
    const slot = selectedRun ? localParts(selectedRun.startUtc, zone) : null;
    return {
      id: `offer-${offer.kind}-${offer.id}-${selectedRun?.id ?? "base"}-${qty}`,
      gameSlug: offer.gameSlug,
      gameName: offer.gameName,
      serviceSlug: offer.kind,
      serviceName: offer.title,
      summary: selectedRun ? `${selectedRun.raidName} · ${selectedRun.difficulty} · ${slot?.dayLabel} ${slot?.timeLabel} · ${qty} ${qty === 1 ? "slot" : "slots"}` : offer.currency ? `${qty} ${offer.currency.perLabel}` : slider ? (rankMode === "rp" ? `${currentRp} to ${desiredRp} RP` : `${slider.ranks[currentIndex]} to ${slider.ranks[desiredIndex]}`) : offer.title,
      amount: qty,
      region: offer.server ?? "",
      queue: "",
      addons: [] as string[],
      exampleAud: usdToAud(subtotal),
      priceRef: {
        type: "offer" as const,
        kind: offer.kind,
        listingId: offer.id,
        amount: offer.currency || selectedRun ? qty : undefined,
        raidRunId: selectedRun?.id,
        currentRank: slider ? slider.ranks[currentIndex] : undefined,
        desiredRank: slider ? slider.ranks[desiredIndex] : undefined,
        currentRp: slider ? currentRp : undefined,
        desiredRp: slider ? desiredRp : undefined,
        rankMode: slider ? rankMode : undefined,
      },
    };
  }

  function addToCart() {
    setError("");
    if (needsRun && !selectedRun) {
      setError("Choose a raid run.");
      return false;
    }
    if (slider && rankPrice && !rankPrice.ok) {
      setError(rankPrice.error);
      return false;
    }
    if (!cart.ready) return false;
    cart.addItem(cartItem());
    setAdded(true);
    return true;
  }

  function buyNow() {
    if (!addToCart()) return;
    if (!user) {
      router.push("/sign-in?next=/checkout");
      return;
    }
    router.push("/checkout");
  }

  const slotSummary = selectedRun ? localParts(selectedRun.startUtc, zone) : null;

  return (
    <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      <p className="text-sm text-[#94a3b8]">{needsRun ? "Book your run" : "Listing price"}</p>
      <p className="mt-1 text-4xl font-extrabold text-[#f8fafc]">
        <Price usd={subtotal} />
      </p>
      {offer.priceNote ? <p className="mt-2 text-xs text-[#94a3b8]">{offer.priceNote}</p> : null}
      {slider ? (
        <div className="mt-3">
          <RankSlider
            gameSlug={offer.gameSlug}
            serviceType={slider.serviceType}
            ranks={slider.ranks}
            apexRp={slider.apexRp}
            rankStepPrices={slider.rankStepPrices}
            rpPricePerBlock={slider.rpPricePerBlock}
            currentIndex={currentIndex}
            desiredIndex={desiredIndex}
            currentRp={currentRp}
            desiredRp={desiredRp}
            mode={rankMode}
            onMode={setRankMode}
            onCurrentIndex={setCurrentIndex}
            onDesiredIndex={setDesiredIndex}
            onCurrentRp={setCurrentRp}
            onDesiredRp={setDesiredRp}
          />
        </div>
      ) : null}
      {selectedRun && slotSummary ? (
        <button type="button" onClick={() => onSelectRun(selectedRun.id)} className="mt-3 w-full rounded-xl border border-[#c4b5fd]/50 bg-[rgba(139,92,246,0.14)] px-3 py-2 text-left text-xs text-[#f8fafc]">
          <span className="block font-bold">
            {slotSummary.dayLabel} · {slotSummary.timeLabel}
          </span>
          <span className="mt-0.5 block text-[#c5ced6]">
            {selectedRun.raidName} · {selectedRun.difficulty} · {selectedRun.lootType} · {selectedRun.openSlots} open {selectedRun.openSlots === 1 ? "slot" : "slots"}
          </span>
        </button>
      ) : null}
      {offer.currency || selectedRun ? (
      <div className="mt-3 flex items-center justify-between rounded-xl bg-[rgba(255,255,255,0.04)] px-2 py-1">
        <button type="button" onClick={() => setQty((value) => Math.max(minQty, value - step))} className="grid size-9 cursor-pointer place-items-center rounded-lg text-lg text-white" aria-label="Decrease quantity">
          −
        </button>
        <span className="text-sm font-bold text-white">{qty}</span>
        <button type="button" onClick={() => setQty((value) => Math.min(maxQty, value + step))} className="grid size-9 cursor-pointer place-items-center rounded-lg text-lg text-white" aria-label="Increase quantity">
          +
        </button>
      </div>
      ) : null}
      <button type="button" onClick={buyNow} className="mt-3 h-12 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-[#ffffff]">
        Buy now
      </button>
      <button type="button" onClick={() => addToCart()} className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[rgba(255,255,255,0.04)] text-sm font-bold text-[#f8fafc]">
        <ShoppingCart className="size-4" aria-hidden="true" />
        Add to cart
      </button>
      <p className="mt-3 text-xs leading-5 text-[#c5ced6]">Buyer Protection: Boostersforyou holds payment until you confirm delivery.</p>
      {added ? (
        <p className="mt-2 text-sm text-[#c5ced6]">
          Added to cart ✓{" "}
          <Link href="/cart" className="font-bold text-[#c4b5fd]">
            View cart
          </Link>
        </p>
      ) : null}
      {error ? <p className="mt-3 text-sm text-[#c5ced6]">{error}</p> : null}
    </section>
  );
}

function useLocalZone() {
  const [zone, setZone] = useState("UTC");
  useEffect(() => {
    setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  }, []);
  return zone;
}

function populatedFields(fields: { label: string; value: string }[]) {
  return fields.filter((field) => {
    const value = field.value.trim();
    return value.length > 0 && value !== "—" && value !== "-";
  });
}

function heroChips(offer: MarketOffer, fields: { label: string; value: string }[]) {
  const chips = fields
    .filter((field) => field.value.trim() && field.value.trim() !== "—" && field.value.trim() !== "-")
    .filter((field) => offer.kind === "accounts" || !/^instant(\s+delivery)?$/i.test(field.value.trim()))
    .map((field) => `${field.label} ${field.value}`);
  return [...new Set(chips)].slice(0, 8);
}

function summaryLine(offer: MarketOffer) {
  const text = offer.detail.trim();
  if (text.length <= 160) return text;
  const sentence = text.split(/(?<=\.)\s/)[0] ?? text;
  return sentence.length <= 180 ? sentence : `${text.slice(0, 157).trim()}…`;
}

function includedItems(offer: MarketOffer, fields: { label: string; value: string }[]) {
  const value = (label: string) => fields.find((field) => field.label.toLowerCase() === label.toLowerCase())?.value;
  if (offer.kind === "accounts") {
    return [
      offer.instantDelivery ? "Instant delivery of account credentials after payment" : `Manual delivery${value("Delivery") ? ` · ${value("Delivery")}` : ""}`,
      "Log in, verify the account, and secure it",
      "Payment stays held for 7 days after you confirm delivery",
    ];
  }
  if (offer.kind === "currency") {
    return [
      value("Delivery") ? `Delivery by ${value("Delivery")}` : "In-game trade or mail delivery",
      offer.currency ? `Minimum order ${offer.currency.min} · ${offer.currency.stock} in stock` : "Amount chosen at checkout",
      "Confirm receipt to release the seller payout",
    ];
  }
  if (offer.kind === "coaching") {
    return [
      value("Format") ? `${value("Format")} with this coach` : "Live coaching session",
      value("Availability") ? `Availability: ${value("Availability")}` : "Schedule the session in chat",
      "Confirm the session to release the seller payout",
    ];
  }
  return [
    offer.playMode ? `${offer.playMode} boost` : "Self-play or piloted boost, as listed",
    value("ETA") ? `ETA ${value("ETA")}` : "Seller ETA confirmed in chat",
    "Confirm completion to release the seller payout",
  ];
}

function howSteps(kind: MarketOffer["kind"]) {
  if (kind === "accounts") return ["Purchase & receive credentials", "Log in, verify & secure account", "Confirm delivery (7-day payout protection)"];
  if (kind === "currency") return ["Choose amount & delivery details", "Receive currency in-game", "Confirm receipt & release payout"];
  if (kind === "coaching") return ["Book your session", "Schedule & join your coach", "Confirm session & release payout"];
  return ["Pick your option & book", "Coordinate with your booster in chat", "Confirm completion & release payout"];
}

function groupDays(runs: RaidRun[], zone: string) {
  const map = new Map<string, { key: string; label: string; count: number }>();
  for (const run of [...runs].sort(byStart)) {
    const parts = localParts(run.startUtc, zone);
    const current = map.get(parts.dayKey);
    if (current) current.count += 1;
    else map.set(parts.dayKey, { key: parts.dayKey, label: parts.dayLabel, count: 1 });
  }
  return [...map.values()];
}

function localParts(startUtc: string, zone: string) {
  const date = new Date(startUtc);
  const safeZone = zone || "UTC";
  const format = (options: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat("en-US", { ...options, timeZone: safeZone }).format(date);
    } catch {
      return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(date);
    }
  };
  const dayKey = (() => {
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: safeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
    } catch {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
    }
  })();
  const hour = Number(format({ hour: "numeric", hourCycle: "h23" }));
  const normalizedHour = hour === 24 ? 0 : hour;
  return {
    dayKey,
    hour: Number.isFinite(normalizedHour) ? normalizedHour : 0,
    dayLabel: format({ weekday: "short", month: "short", day: "numeric" }),
    timeLabel: format({ hour: "numeric", minute: "2-digit" }),
  };
}

function unique(values: string[]) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function byStart(a: RaidRun, b: RaidRun) {
  return Date.parse(a.startUtc) - Date.parse(b.startUtc);
}
