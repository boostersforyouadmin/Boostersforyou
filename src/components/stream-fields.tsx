"use client";

import type { StreamBooster, StreamPlatform } from "@/lib/stream-service";

const platforms: StreamPlatform[] = ["twitch", "kick", "youtube"];

export function StreamFields({
  enabled,
  boosters,
  onEnabled,
  onBoosters,
}: {
  enabled: boolean;
  boosters: StreamBooster[];
  onEnabled: (value: boolean) => void;
  onBoosters: (value: StreamBooster[]) => void;
}) {
  function update(index: number, patch: Partial<StreamBooster>) {
    onBoosters(boosters.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }

  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-[#0b0d14] p-3">
      <label className="flex items-center gap-2 text-sm font-semibold text-white">
        <input type="checkbox" checked={enabled} onChange={(event) => onEnabled(event.target.checked)} />
        Stream service
      </label>
      <p className="mt-1 text-xs text-[#c5ced6]">Optional. Add boosters with a Twitch, Kick, or YouTube link and a private watch code.</p>
      {enabled ? (
        <div className="mt-3 space-y-3">
          {boosters.map((booster, index) => (
            <div key={booster.id} className="grid gap-2 rounded-xl border border-white/10 p-3 sm:grid-cols-2">
              <input className="h-10 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" placeholder="Booster name" value={booster.name} onChange={(event) => update(index, { name: event.target.value })} />
              <select className="h-10 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" value={booster.platform} onChange={(event) => update(index, { platform: event.target.value as StreamPlatform })}>
                {platforms.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <input className="h-10 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white sm:col-span-2" placeholder="Stream link" value={booster.url} onChange={(event) => update(index, { url: event.target.value })} />
              <input className="h-10 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" placeholder="Private watch code" value={booster.watchCode} onChange={(event) => update(index, { watchCode: event.target.value })} />
              <button type="button" className="h-10 text-sm font-semibold text-[#c4b5fd]" onClick={() => onBoosters(boosters.filter((_, itemIndex) => itemIndex !== index))}>
                Remove booster
              </button>
            </div>
          ))}
          <button
            type="button"
            className="h-10 rounded-xl border border-[#c4b5fd] px-3 text-sm font-bold text-[#c4b5fd]"
            onClick={() => onBoosters([...boosters, { id: crypto.randomUUID(), name: "", platform: "twitch", url: "", watchCode: "" }])}
          >
            Add booster
          </button>
        </div>
      ) : null}
    </div>
  );
}
