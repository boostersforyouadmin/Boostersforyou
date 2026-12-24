"use client";

import { useState } from "react";

export function WatchLiveButton({ sellerId, listingId }: { sellerId: string; listingId?: string }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [embed, setEmbed] = useState<string | null>(null);
  const [name, setName] = useState("");

  async function unlock() {
    setError("");
    setEmbed(null);
    const response = await fetch("/api/stream", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sellerId, listingId, code }),
    });
    const body = await response.json();
    if (!response.ok || !body.embed) {
      setError("That code does not open a stream.");
      return;
    }
    setName(body.name ?? "Booster");
    setEmbed(body.embed);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setError("");
          setEmbed(null);
          setCode("");
        }}
        className="inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-white"
      >
        Watch Booster Live
      </button>
      {open ? (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111420] p-4">
            <h2 className="text-lg font-extrabold text-white">Watch Booster Live</h2>
            {embed ? (
              <div className="mt-3">
                <p className="text-sm text-[#c5ced6]">{name}</p>
                <iframe title={`${name} stream`} src={embed} className="mt-2 aspect-video w-full rounded-xl border border-white/10" allow="fullscreen" allowFullScreen />
              </div>
            ) : (
              <>
                <p className="mt-2 text-sm text-[#c5ced6]">Enter the private watch code for this booster.</p>
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className="mt-3 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white"
                  placeholder="Watch code"
                  autoComplete="off"
                />
                {error ? <p className="mt-2 text-sm text-[#f8fafc]">{error}</p> : null}
                <button type="button" onClick={() => void unlock()} className="mt-3 h-11 w-full rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-white">
                  Unlock stream
                </button>
              </>
            )}
            <button type="button" onClick={() => setOpen(false)} className="mt-3 h-11 w-full rounded-xl border border-white/15 text-sm font-bold text-white">
              Close
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function WatchLivePill() {
  return <span className="rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">Watch live</span>;
}
