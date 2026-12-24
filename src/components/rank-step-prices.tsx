"use client";

import { RankBadgeSlot } from "@/components/rank-badge-slot";
import { APEX_RP_BLOCK, rankSteps, rankTrackFor } from "@/lib/rank-ladders";

export function RankStepPrices({
  gameSlug,
  serviceType,
  prices,
  rpPrice,
  onPrices,
  onRpPrice,
}: {
  gameSlug: string;
  serviceType?: string;
  prices: Record<string, number>;
  rpPrice: string;
  onPrices: (next: Record<string, number>) => void;
  onRpPrice: (value: string) => void;
}) {
  const track = rankTrackFor(gameSlug, serviceType);
  if (!track) return null;
  const steps = rankSteps(track.ranks);
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold text-[#8b98a5]">Price for each rank step</p>
      <p className="mt-1 text-xs text-[#c5ced6]">Set a price for every division the buyer can stop on, such as Bronze IV to Bronze III.</p>
      <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
        {steps.map((step) => (
          <li key={step.key} className="flex items-center gap-2">
            <RankBadgeSlot size={24} label={step.from} gameSlug={gameSlug} />
            <span className="min-w-0 flex-1 text-sm text-[#f8fafc]">
              {step.from} to {step.to}
            </span>
            <input
              className="h-10 w-24 rounded-xl border border-white/10 bg-[#0b0d14] px-2 text-sm text-white"
              inputMode="decimal"
              value={prices[step.key] ? String(prices[step.key]) : ""}
              onChange={(event) => onPrices({ ...prices, [step.key]: Number(event.target.value) })}
              aria-label={`Price from ${step.from} to ${step.to}`}
            />
          </li>
        ))}
      </ul>
      {track.apexRp ? (
        <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">
          Price per {APEX_RP_BLOCK} RP (Master to Predator)
          <input
            className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white"
            inputMode="decimal"
            value={rpPrice}
            onChange={(event) => onRpPrice(event.target.value)}
          />
        </label>
      ) : null}
    </div>
  );
}
