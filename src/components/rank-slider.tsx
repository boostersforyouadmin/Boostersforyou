"use client";

import { useMemo, useState } from "react";

import { RankBadgeSlot } from "@/components/rank-badge-slot";
import { APEX_RP_BLOCK, APEX_RP_MAX, APEX_RP_MIN, uniqueTiers } from "@/lib/rank-ladders";
import { priceRankSelection } from "@/lib/rank-price";

type RankSliderProps = {
  gameSlug: string;
  serviceType?: string;
  ranks: string[];
  apexRp: boolean;
  rankStepPrices: Record<string, number>;
  rpPricePerBlock?: number;
  currentIndex: number;
  desiredIndex: number;
  currentRp: number;
  desiredRp: number;
  mode: "rank" | "rp";
  onMode: (mode: "rank" | "rp") => void;
  onCurrentIndex: (value: number) => void;
  onDesiredIndex: (value: number) => void;
  onCurrentRp: (value: number) => void;
  onDesiredRp: (value: number) => void;
};

export function RankSlider(props: RankSliderProps) {
  const price = priceRankSelection({
    gameSlug: props.gameSlug,
    serviceType: props.serviceType,
    rankStepPrices: props.rankStepPrices,
    rpPricePerBlock: props.rpPricePerBlock,
    currentRank: props.ranks[props.currentIndex],
    desiredRank: props.ranks[props.desiredIndex],
    currentRp: props.currentRp,
    desiredRp: props.desiredRp,
    mode: props.mode,
  });

  return (
    <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
      <h2 className="text-lg font-extrabold text-[#f8fafc]">Choose your ranks</h2>
      {props.apexRp ? (
        <div className="mt-3 flex gap-2">
          <Tab active={props.mode === "rank"} onClick={() => props.onMode("rank")}>
            Rookie IV to Master
          </Tab>
          <Tab active={props.mode === "rp"} onClick={() => props.onMode("rp")}>
            Master to Predator
          </Tab>
        </div>
      ) : null}
      {props.mode === "rp" && props.apexRp ? <RpTrack {...props} /> : <DivisionTrack {...props} />}
      <p className="mt-4 text-sm font-semibold text-[#f8fafc]">
        {price.ok ? `Boost price $${price.usd.toFixed(2)}` : price.error}
      </p>
    </section>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-10 rounded-full px-4 text-sm font-bold ${active ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-white" : "border border-white/15 text-[#f8fafc]"}`}
    >
      {children}
    </button>
  );
}

function DivisionTrack({
  gameSlug,
  ranks,
  currentIndex,
  desiredIndex,
  onCurrentIndex,
  onDesiredIndex,
}: RankSliderProps) {
  const max = Math.max(1, ranks.length - 1);
  const current = ranks[currentIndex] ?? ranks[0];
  const desired = ranks[desiredIndex] ?? ranks[ranks.length - 1];
  const tiers = useMemo(() => uniqueTiers(ranks), [ranks]);

  function moveCurrent(next: number) {
    const value = Math.min(next, desiredIndex - 1);
    onCurrentIndex(Math.max(0, value));
  }
  function moveDesired(next: number) {
    const value = Math.max(next, currentIndex + 1);
    onDesiredIndex(Math.min(max, value));
  }

  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-4">
        <HandleReadout caption="Current rank" rank={current} gameSlug={gameSlug} />
        <HandleReadout caption="Desired rank" rank={desired} gameSlug={gameSlug} align="right" />
      </div>
      <div className="relative mt-4 h-11">
        <div className="absolute top-1/2 right-0 left-0 h-1.5 -translate-y-1/2 rounded-full bg-white/15" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)]"
          style={{ left: `${(currentIndex / max) * 100}%`, right: `${100 - (desiredIndex / max) * 100}%` }}
        />
        <input
          aria-label="Current rank"
          type="range"
          min={0}
          max={max}
          value={currentIndex}
          onChange={(event) => moveCurrent(Number(event.target.value))}
          className="rank-range absolute inset-0 w-full"
        />
        <input
          aria-label="Desired rank"
          type="range"
          min={0}
          max={max}
          value={desiredIndex}
          onChange={(event) => moveDesired(Number(event.target.value))}
          className="rank-range absolute inset-0 w-full"
        />
      </div>
      <div className="mt-3 flex justify-between gap-1 overflow-x-auto">
        {tiers.map((tier) => (
          <span key={tier} className="shrink-0 text-[11px] font-semibold text-[#f8fafc] sm:text-xs">
            {tier}
          </span>
        ))}
      </div>
    </div>
  );
}

function RpTrack({ gameSlug, currentRp, desiredRp, onCurrentRp, onDesiredRp }: RankSliderProps) {
  const min = APEX_RP_MIN;
  const max = APEX_RP_MAX;
  const [currentDraft, setCurrentDraft] = useState<string | null>(null);
  const [desiredDraft, setDesiredDraft] = useState<string | null>(null);
  function clampRp(value: number, fallback: number) {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, Math.round(value)));
  }
  function moveCurrent(next: number) {
    onCurrentRp(Math.max(min, Math.min(clampRp(next, min), desiredRp - APEX_RP_BLOCK)));
  }
  function moveDesired(next: number) {
    onDesiredRp(Math.max(clampRp(next, min + APEX_RP_BLOCK), currentRp + APEX_RP_BLOCK));
  }
  function commitCurrent() {
    moveCurrent(Number(currentDraft) || min);
    setCurrentDraft(null);
  }
  function commitDesired() {
    moveDesired(Number(desiredDraft) || min + APEX_RP_BLOCK);
    setDesiredDraft(null);
  }
  return (
    <div className="mt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-[#f8fafc]">
          Current RP
          <input
            className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white"
            inputMode="numeric"
            min={min}
            max={max}
            value={currentDraft ?? String(currentRp)}
            onFocus={() => setCurrentDraft(String(currentRp))}
            onChange={(event) => setCurrentDraft(event.target.value)}
            onBlur={commitCurrent}
          />
        </label>
        <label className="text-xs font-semibold text-[#f8fafc]">
          Desired RP
          <input
            className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white"
            inputMode="numeric"
            min={min + APEX_RP_BLOCK}
            max={max}
            value={desiredDraft ?? String(desiredRp)}
            onFocus={() => setDesiredDraft(String(desiredRp))}
            onChange={(event) => setDesiredDraft(event.target.value)}
            onBlur={commitDesired}
          />
        </label>
      </div>
      <div className="relative mt-4 h-11">
        <div className="absolute top-1/2 right-0 left-0 h-1.5 -translate-y-1/2 rounded-full bg-white/15" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)]"
          style={{ left: `${((currentRp - min) / (max - min)) * 100}%`, right: `${100 - ((desiredRp - min) / (max - min)) * 100}%` }}
        />
        <input aria-label="Current RP" type="range" min={min} max={max} step={APEX_RP_BLOCK} value={currentRp} onChange={(event) => moveCurrent(Number(event.target.value))} className="rank-range absolute inset-0 w-full" />
        <input aria-label="Desired RP" type="range" min={min} max={max} step={APEX_RP_BLOCK} value={desiredRp} onChange={(event) => moveDesired(Number(event.target.value))} className="rank-range absolute inset-0 w-full" />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="flex flex-col items-start gap-1">
          <RankBadgeSlot size={60} label="Master" gameSlug={gameSlug} />
          <span className="text-xs font-semibold text-[#f8fafc]">Master</span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <RankBadgeSlot size={60} label="Apex Predator" gameSlug={gameSlug} />
          <span className="text-xs font-semibold text-[#f8fafc]">Apex Predator</span>
        </div>
      </div>
    </div>
  );
}

function HandleReadout({
  caption,
  rank,
  gameSlug,
  align,
}: {
  caption: string;
  rank: string;
  gameSlug: string;
  align?: "right";
}) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <p className="text-xs font-semibold text-[#f8fafc]">{caption}</p>
      <div className={`mt-2 flex items-center gap-2 ${align === "right" ? "justify-end" : ""}`}>
        <RankBadgeSlot size={60} label={rank} gameSlug={gameSlug} />
        <p className="text-sm font-bold text-[#f8fafc]">{rank}</p>
      </div>
    </div>
  );
}
