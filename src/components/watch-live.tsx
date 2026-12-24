"use client";

import { Lock, Play, Radio } from "lucide-react";
import { useState, type FormEvent } from "react";

import { SellerChat } from "@/components/seller-chat";
import { useAuth } from "@/lib/auth";

export function WatchLiveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-white"
    >
      <Radio className="size-3.5" />
      Watch Booster Live
    </button>
  );
}

export function WatchBoosterLive({
  sellerId,
  sellerName,
  sellerInitials,
  presence,
  owner,
}: {
  sellerId: string;
  sellerName: string;
  sellerInitials: string;
  presence: "online" | "away" | "offline";
  owner: boolean;
}) {
  const { user } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [embed, setEmbed] = useState<string | null>(null);
  const [boosterName, setBoosterName] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  async function unlock(event?: FormEvent) {
    event?.preventDefault();
    setError("");
    if (code.trim().length < 4) {
      setError("Enter the watch code.");
      return;
    }
    setUnlocking(true);
    try {
      const response = await fetch("/api/stream", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sellerId, code }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.embed) {
        setEmbed(null);
        setError(typeof body.error === "string" ? body.error : "That code does not open a stream.");
        return;
      }
      setBoosterName(typeof body.name === "string" && body.name ? body.name : "Booster");
      setEmbed(body.embed);
    } catch {
      setEmbed(null);
      setError("That code does not open a stream.");
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <div id="watch" className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold text-[#f8fafc]">{embed ? "Booster stream" : "Watch Booster Live"}</h2>
            <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] font-semibold text-[#c5ced6]">Twitch · YouTube · Kick embed</span>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${embed ? "bg-[rgba(16,185,129,0.16)] text-[#6ee7b7]" : "bg-[rgba(255,255,255,0.06)] text-[#c5ced6]"}`}>
            {embed ? "Unlocked with code" : "Locked"}
          </span>
        </div>
        <div className="relative mx-3 mb-3 min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#0b0d14] sm:min-h-[360px]">
          {embed ? (
            <iframe title={`${boosterName} stream`} src={embed} className="aspect-video h-full min-h-[280px] w-full sm:min-h-[360px]" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
          ) : (
            <div className="grid min-h-[280px] place-items-center bg-[radial-gradient(circle_at_top,#1b1938,transparent_55%),linear-gradient(180deg,#121526,#0b0d14)] p-4 sm:min-h-[360px]">
              <form onSubmit={(event) => void unlock(event)} className="w-full max-w-sm rounded-2xl border border-white/10 bg-[rgba(17,20,32,0.92)] p-5 text-center shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-white">
                  <Lock className="size-5" />
                </span>
                <h3 className="mt-3 text-xl font-extrabold text-[#f8fafc]">Enter code</h3>
                <p className="mt-2 text-sm leading-6 text-[#c5ced6]">Enter the code for this booster&apos;s stream to start watching.</p>
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className="mt-4 h-11 w-full rounded-xl border border-[#8b5cf6]/50 bg-[#0b0d14] px-3 text-center text-sm tracking-[0.2em] text-white outline-none"
                  placeholder="Enter code"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
                {error ? <p className="mt-2 text-sm text-[#fda4af]">{error}</p> : null}
                <button type="submit" disabled={unlocking} className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-white disabled:opacity-60">
                  <Play className="size-4 fill-current" />
                  {unlocking ? "Checking code…" : "Watch stream"}
                </button>
                <p className="mt-3 text-xs text-[#94a3b8]">
                  No code yet? Ask <span className="font-semibold text-[#c4b5fd]">{sellerName}</span> in the chat on the right →
                </p>
              </form>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 text-xs text-[#94a3b8]">
          {embed ? (
            <>
              <p>
                <span className="font-semibold text-[#6ee7b7]">Code accepted · watching live.</span> {boosterName}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmbed(null);
                  setBoosterName("");
                  setCode("");
                  setError("");
                }}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold text-[#f8fafc]"
              >
                Lock stream
              </button>
            </>
          ) : (
            <p>Booster stream locked · enter the code to watch. Some of this seller&apos;s boosters stream their boosts.</p>
          )}
        </div>
      </section>
      <SellerChat key={`${sellerId}:${user?.id ?? "guest"}:${owner ? "owner" : "visitor"}`} sellerId={sellerId} sellerName={sellerName} sellerInitials={sellerInitials} presence={presence} owner={owner} />
    </div>
  );
}

export function WatchLivePill() {
  return <span className="rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">Watch live</span>;
}
