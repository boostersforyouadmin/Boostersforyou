"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { GameOfferCard } from "@/components/game-offer-card";
import { GamePageHelp } from "@/components/game-page-help";
import { ScrollFade } from "@/components/scroll-fade";
import { Price } from "@/components/price";
import type { MarketCard, OfferKind } from "@/lib/buyer-market";
import { formatFromUsd, type CurrencyCode } from "@/lib/currency";
import { useCurrency } from "@/lib/currency-context";
import { supportsCategory } from "@/lib/game-schemas";

const tabs: { id: OfferKind; label: string }[] = [
  { id: "boosting", label: "Boosting" },
  { id: "accounts", label: "Accounts" },
  { id: "currency", label: "Currency" },
  { id: "coaching", label: "Coaching" },
];

const noun: Record<OfferKind, string> = {
  boosting: "boosting",
  accounts: "account",
  currency: "currency",
  coaching: "coaching",
};

type Version = { slug: string; label: string };

function sectionTab(value: string | null): OfferKind {
  if (value === "accounts" || value === "currency" || value === "coaching" || value === "boosting") return value;
  return "boosting";
}

export function OfferBoard(props: {
  gameSlug: string;
  gameName: string;
  hero: string;
  logo?: string | null;
  versions?: Version[];
}) {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-sm text-[#c5ced6]">Loading offers…</p>}>
      <OfferBoardInner {...props} />
    </Suspense>
  );
}

function OfferBoardInner({
  gameSlug,
  gameName,
  hero,
  logo = null,
  versions = [],
}: {
  gameSlug: string;
  gameName: string;
  hero: string;
  logo?: string | null;
  versions?: Version[];
}) {
  const router = useRouter();
  const { currency } = useCurrency();
  const searchParams = useSearchParams();
  const requestedRaw = searchParams.get("tab");
  const requestedTab = sectionTab(requestedRaw);
  const requested = supportsCategory(gameSlug, requestedTab) ? requestedTab : (["boosting", "accounts", "currency", "coaching"] as OfferKind[]).find((item) => supportsCategory(gameSlug, item)) ?? "boosting";
  const [offers, setOffers] = useState<Record<OfferKind, MarketCard[]> | null>(null);
  const [tab, setTab] = useState<OfferKind>(requested);
  const [servers, setServers] = useState<string[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [deliveries, setDeliveries] = useState<string[]>([]);
  const [priceBand, setPriceBand] = useState("any");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [sort, setSort] = useState("recommended");
  const [shown, setShown] = useState(24);

  useEffect(() => {
    setShown(24);
  }, [servers, services, deliveries, priceBand, onlineOnly, sort, tab]);

  useEffect(() => {
    setTab(requested);
  }, [requested, gameSlug]);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/market?game=${encodeURIComponent(gameSlug)}`)
      .then((response) => response.json())
      .then((body) => {
        if (!cancelled) setOffers(body.offers ?? { boosting: [], accounts: [], currency: [], coaching: [] });
      })
      .catch(() => {
        if (!cancelled) setOffers({ boosting: [], accounts: [], currency: [], coaching: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [gameSlug]);

  useEffect(() => {
    if (!requestedRaw || requestedRaw === requested) return;
    const next = new URLSearchParams(searchParams.toString());
    if (requested === "boosting") next.delete("tab");
    else next.set("tab", requested);
    const query = next.toString();
    router.replace(query ? `/games/${gameSlug}?${query}` : `/games/${gameSlug}`, { scroll: false });
  }, [requestedRaw, requested, gameSlug, router, searchParams]);

  function pickTab(next: OfferKind) {
    setTab(next);
    setServers([]);
    setServices([]);
    setDeliveries([]);
    setPriceBand("any");
    setOnlineOnly(false);
    setShown(24);
    const query = next === "boosting" ? "" : `?tab=${next}`;
    router.replace(`/games/${gameSlug}${query}`, { scroll: false });
  }

  function clearFilters() {
    setServers([]);
    setServices([]);
    setDeliveries([]);
    setPriceBand("any");
    setOnlineOnly(false);
  }

  const pool = offers?.[tab] ?? [];
  const serverOptions = useMemo(() => unique(pool.map((item) => item.server)), [pool]);
  const serviceOptions = useMemo(() => unique(pool.map((item) => item.service)), [pool]);
  const deliveryOptions = useMemo(() => unique(pool.flatMap((item) => item.deliveries ?? [])), [pool]);
  const visible = useMemo(() => {
    const filtered = pool.filter((item) => {
      if (servers.length && !/^any(\s+server)?$/i.test(item.server ?? "") && (!item.server || !servers.includes(item.server))) return false;
      if (services.length && (!item.service || !services.includes(item.service))) return false;
      if (deliveries.length && !item.chips.some((chip) => deliveries.includes(chip))) return false;
      if (onlineOnly && item.seller?.presence !== "online") return false;
      return inPrice(item, priceBand);
    });
    const copy = [...filtered];
    if (sort === "low") copy.sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === "high") copy.sort((a, b) => priceOf(b) - priceOf(a));
    return copy;
  }, [pool, servers, services, deliveries, priceBand, onlineOnly, sort]);

  const countLabel = `${visible.length} ${noun[tab]} ${visible.length === 1 ? "offer" : "offers"}`;
  const lowest = lowestPrice(pool);
  const onlineSellers = new Set(pool.filter((item) => item.seller?.presence === "online").map((item) => item.seller?.id)).size;

  return (
    <div className="pb-24 md:pb-10">
      <section className="relative isolate min-h-[16.5rem] overflow-hidden sm:min-h-[22rem]">
        <Image src={hero} alt="" fill priority sizes="100vw" className="object-cover object-[center_30%] sm:object-[70%_center]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#0b0d14_0%,rgba(15,17,21,0.82)_46%,rgba(15,17,21,0.35)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,#0b0d14_0%,rgba(15,17,21,0.35)_34%,transparent_62%)]" />
        <div className="relative z-10 site-shell flex flex-col justify-end pt-8 pb-14 sm:min-h-[22rem] sm:pt-10">
          {versions.length > 1 ? (
            <ScrollFade className="mb-3">
              <div className="flex w-max gap-2 pb-1">
              {versions.map((version) => (
                <Link
                  key={version.slug}
                  href={`/games/${version.slug}`}
                  className={`shrink-0 rounded-lg px-3 py-1 text-sm font-semibold ${version.slug === gameSlug ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border border-white/20 text-[#f8fafc]"}`}
                >
                  {version.label}
                </Link>
              ))}
              </div>
            </ScrollFade>
          ) : null}
          <p className="text-sm text-[#c5ced6]">
            <Link href="/games" className="hover:text-[#c4b5fd]">Games</Link>
            <span aria-hidden="true"> › </span>
            <Link href={`/games/${gameSlug}`} className="hover:text-[#c4b5fd]">{gameName}</Link>
            <span aria-hidden="true"> › </span>
            <span className="text-[#f8fafc]">{tabs.find((item) => item.id === tab)?.label ?? "Boosting"}</span>
          </p>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
              {logo ? (
                <span className="relative block h-14 w-[120px] shrink-0 sm:h-16">
                  <Image src={logo} alt="" fill sizes="120px" className="object-contain object-left" unoptimized={gameSlug === "world-of-warcraft"} />
                </span>
              ) : null}
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-[0.16em] text-[#c4b5fd] uppercase">
                  {gameName} · {tabs.find((item) => item.id === tab)?.label ?? "Boosting"}
                </p>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#f8fafc] [text-shadow:0_2px_16px_rgba(0,0,0,0.9)] sm:text-5xl">
                  {gameName} {tabs.find((item) => item.id === tab)?.label ?? "Boosting"}
                </h1>
                <p className="mt-2 max-w-xl text-sm text-[#c5ced6]">Seller offers for this game. Open an offer to see the seller and message them before you buy.</p>
              </div>
            </div>
            <div className="grid w-full grid-cols-3 divide-x divide-white/10 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.04)]/85 px-2 py-3 sm:px-5 lg:w-auto lg:min-w-[28rem]">
              <div className="px-2 text-center sm:px-3">
                <p className="text-lg font-extrabold text-[#f8fafc]">{offers ? pool.length : "—"}</p>
                <p className="mt-0.5 text-[11px] text-[#c5ced6]">{offers ? `${tab} ${pool.length === 1 ? "offer" : "offers"}` : "Loading"}</p>
              </div>
              <div className="px-2 text-center sm:px-3">
                <p className="text-lg font-extrabold text-[#f8fafc]">
                  {offers && pool.length > 0 ? (
                    <>
                      <span className="mr-1 text-emerald-400" aria-hidden="true">•</span>
                      {onlineSellers}
                    </>
                  ) : (
                    "—"
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-[#c5ced6]">{offers && pool.length === 0 ? "No offers yet" : "sellers online now"}</p>
              </div>
              <div className="px-2 text-center sm:px-3">
                <p className="text-lg font-extrabold text-[#f8fafc]">
                  {lowest ? <>From {lowest.usd != null ? <Price usd={lowest.usd} /> : <Price aud={lowest.aud ?? 0} />}</> : "—"}
                </p>
                <p className="mt-0.5 text-[11px] text-[#c5ced6]">{lowest ? `${currency} · all prices` : "No offers yet"}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-20 site-shell -mt-7">
        <div className="grid w-full gap-1 rounded-2xl bg-[rgba(255,255,255,0.045)] p-1 shadow-lg" style={{ gridTemplateColumns: `repeat(${Math.max(1, tabs.filter((item) => supportsCategory(gameSlug, item.id)).length)}, minmax(0, 1fr))` }}>
          {tabs.filter((item) => supportsCategory(gameSlug, item.id)).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => pickTab(item.id)}
              className={`min-w-0 cursor-pointer rounded-xl px-1 py-2.5 text-[11px] font-bold sm:px-4 sm:text-sm ${tab === item.id ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "text-[#c5ced6]"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sticky top-16 z-30 border-b border-white/10 bg-[#0b0d14]/95 backdrop-blur">
        <div className="site-shell py-3">
          <ScrollFade>
          <div className="flex w-max items-center gap-2 pb-1">
            <FilterMenu label="Server" options={serverOptions} selected={servers} onChange={setServers} />
            <FilterMenu label="Service" options={serviceOptions} selected={services} onChange={setServices} />
            <FilterMenu label="Delivery" options={deliveryOptions} selected={deliveries} onChange={setDeliveries} />
            <ChoiceMenu
              label="Price"
              value={priceBand}
              onChange={setPriceBand}
              options={[
                { id: "any", label: "Any" },
                { id: "under", label: `Under ${moneyLabel(20, currency)}` },
                { id: "mid", label: `${moneyLabel(20, currency)}–${moneyLabel(50, currency)}` },
                { id: "over", label: `Over ${moneyLabel(50, currency)}` },
              ]}
            />
            <button
              type="button"
              aria-pressed={onlineOnly}
              onClick={() => setOnlineOnly((value) => !value)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold ${onlineOnly ? "border-[#c4b5fd] bg-[rgba(139,92,246,0.28)] text-[#f8fafc]" : "border-white/10 bg-[rgba(255,255,255,0.045)] text-[#c5ced6]"}`}
            >
              Online now
              <span className={`relative h-5 w-9 rounded-full ${onlineOnly ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)]" : "bg-white/15"}`}>
                <span className={`absolute top-0.5 size-4 rounded-full bg-white transition ${onlineOnly ? "left-4" : "left-0.5"}`} />
              </span>
            </button>
            <ChoiceMenu
              label="Sort by"
              value={sort}
              onChange={setSort}
              options={[
                { id: "recommended", label: "Recommended" },
                { id: "low", label: "Price: low to high" },
                { id: "high", label: "Price: high to low" },
              ]}
            />
          </div>
          </ScrollFade>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm">
            <p className="font-semibold text-[#f8fafc]">{offers ? countLabel : "Loading offers…"}</p>
            <p className="text-right text-xs font-semibold text-[#c4b5fd]">Every order is covered by Buyer Protection</p>
          </div>
        </div>
      </div>

      <div className="site-shell pt-4">
        {offers && visible.length === 0 && pool.length > 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
            <p className="font-bold text-white">No offers match your filters</p>
            <button type="button" onClick={clearFilters} className="mt-4 inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
              Clear all filters
            </button>
          </div>
        ) : null}
        {offers && visible.length === 0 && pool.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
            <p className="font-bold text-white">No {noun[tab]} offers yet.</p>
            <p className="mt-2 text-sm text-[#c5ced6]">Sellers have not posted any for this game.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/seller" className="inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
                Sell for this game
              </Link>
              <Link href={`/contact?game=${encodeURIComponent(gameSlug)}`} className="inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">
                Request a custom quote
              </Link>
            </div>
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 md:gap-[18px] xl:grid-cols-4">
          {visible.slice(0, shown).map((offer) => (
            <GameOfferCard key={`${offer.kind}-${offer.id}`} offer={offer} />
          ))}
        </div>
        {visible.length > shown ? (
          <button type="button" onClick={() => setShown((value) => value + 24)} className="mt-4 h-11 cursor-pointer rounded-xl border border-white/15 px-4 text-sm font-bold text-white">
            Show more
          </button>
        ) : null}
        <GamePageHelp />
      </div>
    </div>
  );
}

function FilterMenu({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuBox, setMenuBox] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = ref.current?.getBoundingClientRect();
      if (rect) setMenuBox({ top: rect.bottom + 8, left: rect.left });
    }
    function close(event: MouseEvent) {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    }
    place();
    document.addEventListener("mousedown", close);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);
  const summary = selected.length ? `${label} · ${selected.length}` : label;
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((value) => !value)} className="rounded-full border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 py-2 text-sm font-semibold text-[#c5ced6]">
        {summary} ▾
      </button>
      {open && menuBox ? createPortal(
        <div ref={menuRef} className="fixed z-50 max-h-64 w-56 overflow-y-auto rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#111420] p-2 shadow-2xl" style={{ top: menuBox.top, left: menuBox.left }}>
          {options.length === 0 ? <p className="px-2 py-1 text-sm text-[#8b98a5]">Nothing to filter</p> : null}
          {options.map((option) => {
            const on = selected.includes(option);
            return (
              <label key={option} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-[#f8fafc] hover:bg-white/5">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => onChange(on ? selected.filter((item) => item !== option) : [...selected, option])}
                  className="size-4 accent-[#c4b5fd]"
                />
                {option}
              </label>
            );
          })}
        </div>,
        document.body,
      ) : null}
    </div>
  );
}

function ChoiceMenu({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuBox, setMenuBox] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = ref.current?.getBoundingClientRect();
      if (rect) setMenuBox({ top: rect.bottom + 8, left: rect.left });
    }
    function close(event: MouseEvent) {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    }
    place();
    document.addEventListener("mousedown", close);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);
  const current = options.find((item) => item.id === value)?.label ?? label;
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((item) => !item)} className="rounded-full border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 py-2 text-sm font-semibold text-[#c5ced6]">
        {label === current ? label : `${label} · ${current}`} ▾
      </button>
      {open && menuBox
        ? createPortal(
            <div ref={menuRef} className="fixed z-50 max-h-64 w-56 overflow-y-auto rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#111420] p-2 shadow-2xl" style={{ top: menuBox.top, left: menuBox.left }}>
              {options.map((option) => {
                const on = option.id === value;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      onChange(option.id);
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center rounded-lg px-2 py-1.5 text-left text-sm ${on ? "bg-[rgba(139,92,246,0.14)] font-bold text-[#c4b5fd]" : "text-[#f8fafc] hover:bg-white/5"}`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function moneyLabel(usd: number, currency: CurrencyCode) {
  return formatFromUsd(usd, currency);
}

function unique(values: Array<string | null>) {
  return [...new Set(values.filter((item): item is string => Boolean(item)))];
}

function priceOf(offer: MarketCard) {
  return offer.priceUsd ?? offer.priceAud ?? Number.POSITIVE_INFINITY;
}

function amount(offer: MarketCard) {
  return offer.priceUsd ?? offer.priceAud;
}

function inPrice(offer: MarketCard, band: string) {
  if (band === "any") return true;
  const value = amount(offer);
  if (value == null) return false;
  if (band === "under") return value < 20;
  if (band === "mid") return value >= 20 && value <= 50;
  return value > 50;
}

function lowestPrice(offers: MarketCard[]) {
  let best: { usd: number | null; aud: number | null; value: number } | null = null;
  for (const offer of offers) {
    const value = amount(offer);
    if (value == null || !Number.isFinite(value)) continue;
    if (!best || value < best.value) best = { usd: offer.priceUsd, aud: offer.priceAud, value };
  }
  return best;
}
