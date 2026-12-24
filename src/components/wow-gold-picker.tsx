"use client";

import { useEffect, useMemo, useState } from "react";

import { wowGoldFactions, wowGoldRealms } from "@/lib/wow-gold";

type PriceRow = { realm: string; faction: string; lowestUsd: number | null };

export function WowGoldPicker({
  gameSlug,
  realm,
  faction,
  onRealm,
  onFaction,
}: {
  gameSlug: string;
  realm: string;
  faction: string;
  onRealm: (value: string, region?: string) => void;
  onFaction: (value: string) => void;
}) {
  const realms = useMemo(() => wowGoldRealms(gameSlug), [gameSlug]);
  const factions = wowGoldFactions(gameSlug);
  const [query, setQuery] = useState("");
  const [prices, setPrices] = useState<PriceRow[]>([]);

  useEffect(() => {
    void fetch(`/api/gold-prices?game=${encodeURIComponent(gameSlug)}`)
      .then((response) => response.json())
      .then((body) => setPrices(Array.isArray(body.rows) ? body.rows : []))
      .catch(() => setPrices([]));
  }, [gameSlug]);

  const visible = realms.filter((item) => !query.trim() || item.name.toLowerCase().includes(query.trim().toLowerCase()));

  function lowest(name: string) {
    const hits = prices.filter((row) => row.realm === name && (!faction || row.faction === faction || row.faction === "Both"));
    const amounts = hits.map((row) => row.lowestUsd).filter((value): value is number => value != null);
    return amounts.length ? Math.min(...amounts) : null;
  }

  return (
    <div className="sm:col-span-2">
      <p className="text-xs font-semibold text-[#8b98a5]">Server / realm</p>
      <p className="mt-1 text-xs text-[#c5ced6]">Pick the realm and faction. Each realm shows the current lowest selling price per 100k gold.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {factions.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onFaction(item)}
            className={`h-10 rounded-full px-4 text-sm font-bold ${faction === item ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-white" : "border border-white/15 text-[#f8fafc]"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search realms"
        className="mt-3 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white"
      />
      <ul className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-white/10 bg-[#0b0d14]">
        {visible.map((item) => {
          const price = lowest(item.name);
          const selected = realm === item.name;
          return (
            <li key={`${item.region}-${item.name}`}>
              <button
                type="button"
                onClick={() => onRealm(item.name, item.region)}
                className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm ${selected ? "bg-[rgba(139,92,246,0.18)] text-white" : "text-[#f8fafc] hover:bg-white/5"}`}
              >
                <span>
                  {item.name}
                  <span className="ml-2 text-xs text-[#c5ced6]">{[item.region, item.type].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-[#f8fafc]">{price == null ? "no listings yet" : `$${price.toFixed(2)} / 100k`}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
