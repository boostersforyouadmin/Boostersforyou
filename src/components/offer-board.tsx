"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Price } from "@/components/price";
import type { MarketCard, OfferKind } from "@/lib/buyer-market";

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

export function OfferBoard({ gameSlug }: { gameSlug: string }) {
  const [offers, setOffers] = useState<Record<OfferKind, MarketCard[]> | null>(null);
  const [tab, setTab] = useState<OfferKind>("boosting");
  const [servers, setServers] = useState<string[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [sort, setSort] = useState("recommended");
  const [shown, setShown] = useState(24);

  useEffect(() => {
    setShown(24);
  }, [servers, services, sort, tab]);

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

  function pickTab(next: OfferKind) {
    setTab(next);
    setServers([]);
    setServices([]);
    setShown(24);
  }

  const pool = offers?.[tab] ?? [];
  const serverOptions = useMemo(() => unique(pool.map((item) => item.server)), [pool]);
  const serviceOptions = useMemo(() => unique(pool.map((item) => item.service)), [pool]);
  const visible = useMemo(() => {
    const filtered = pool.filter((item) => {
      if (servers.length && (!item.server || !servers.includes(item.server))) return false;
      if (services.length && (!item.service || !services.includes(item.service))) return false;
      return true;
    });
    const copy = [...filtered];
    if (sort === "low") copy.sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === "high") copy.sort((a, b) => priceOf(b) - priceOf(a));
    return copy;
  }, [pool, servers, services, sort]);

  const countLabel = `${visible.length} ${noun[tab]} ${visible.length === 1 ? "offer" : "offers"}`;

  return (
    <div className="mt-5">
      <div className="flex w-full gap-1 overflow-x-auto rounded-xl bg-[#171a21] p-1 sm:inline-flex sm:w-auto">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => pickTab(item.id)}
            className={`min-w-0 flex-1 cursor-pointer rounded-lg px-2 py-2 text-sm font-bold sm:flex-none sm:px-4 ${tab === item.id ? "bg-[#22d3ee] text-[#041316]" : "text-[#c5ced6]"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-white/10 bg-[#171a21] p-4">
          <h2 className="text-sm font-bold text-white">Filter</h2>
          <FilterGroup label="Server" options={serverOptions} selected={servers} onChange={setServers} />
          <FilterGroup label="Service" options={serviceOptions} selected={services} onChange={setServices} />
          {serverOptions.length === 0 && serviceOptions.length === 0 ? (
            <p className="mt-3 text-sm text-[#c5ced6]">No filters for this list.</p>
          ) : null}
        </aside>

        <section>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-[#c5ced6]">{offers ? countLabel : "Loading offers…"}</p>
            <label className="text-sm text-[#c5ced6]">
              <span className="sr-only">Sort</span>
              Sort by{" "}
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="cursor-pointer bg-transparent font-semibold text-white"
              >
                <option value="recommended">Recommended</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
          </div>

          {offers && visible.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-white/10 bg-[#171a21] p-5">
              <p className="font-bold text-white">No {noun[tab]} offers yet.</p>
              <p className="mt-2 text-sm text-[#c5ced6]">
                <Link href="/seller/signup" className="font-bold text-[#22d3ee]">
                  Become a seller
                </Link>{" "}
                to list one.
              </p>
            </div>
          ) : null}

          <div key={`${tab}|${sort}|${servers.join("|")}|${services.join("|")}`} className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {visible.slice(0, shown).map((offer) => (
              <article key={offer.id} className="flex min-h-44 flex-col rounded-2xl border border-white/10 bg-[#171a21] p-3">
                <h3 className="text-sm font-bold leading-5 text-white">{offer.title}</h3>
                <div className="mt-2 flex flex-wrap gap-1">
                  {offer.chips.map((chip) => (
                    <span key={chip} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-[#c5ced6]">
                      {chip}
                    </span>
                  ))}
                </div>
                {offer.seller ? (
                  <Link href={`/sellers/${offer.seller.id}`} className="mt-3 flex items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#22d3ee] text-[11px] font-bold text-[#041316]">
                      {initials(offer.seller.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-[#22d3ee]">{offer.seller.name}</span>
                      <span className="block truncate text-xs text-[#c5ced6]">
                        {offer.seller.positiveLabel ?? "No rating yet"}
                        {offer.seller.completed > 0 ? ` · ${offer.seller.completed} orders` : ""}
                      </span>
                    </span>
                  </Link>
                ) : (
                  <p className="mt-3 text-xs text-[#c5ced6]">Site price</p>
                )}
                <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                  <p className="text-lg font-extrabold text-white">
                    {offer.priceUsd != null ? <Price usd={offer.priceUsd} /> : offer.priceAud != null ? <Price aud={offer.priceAud} /> : "Quote"}
                    {offer.priceFrom ? <span className="ml-1 text-xs font-semibold text-[#c5ced6]">from</span> : null}
                    {offer.priceNote ? <span className="mt-0.5 block text-[11px] font-medium text-[#c5ced6]">{offer.priceNote}</span> : null}
                  </p>
                  <Link href={offer.href} className="shrink-0 rounded-lg bg-[#22d3ee] px-3 py-1.5 text-sm font-bold text-[#041316]">
                    View
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {visible.length > shown ? (
            <button type="button" onClick={() => setShown((value) => value + 24)} className="mt-4 h-11 cursor-pointer rounded-xl border border-white/15 px-4 text-sm font-bold text-white">
              Show more
            </button>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function FilterGroup({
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
  if (options.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-[11px] font-bold tracking-wide text-[#8b98a5] uppercase">{label}</p>
      <ul className="mt-2 space-y-1.5">
        {options.map((option) => {
          const on = selected.includes(option);
          return (
            <li key={option}>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#f4f7f8]">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => onChange(on ? selected.filter((item) => item !== option) : [...selected, option])}
                  className="size-4 accent-[#22d3ee]"
                />
                {option}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function unique(values: Array<string | null>) {
  return [...new Set(values.filter((item): item is string => Boolean(item)))];
}

function priceOf(offer: MarketCard) {
  return offer.priceUsd ?? offer.priceAud ?? Number.POSITIVE_INFINITY;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
