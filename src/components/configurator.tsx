"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { useCart } from "@/lib/cart";
import { examplePrice, regions, type Offer } from "@/lib/catalog";
import { Price } from "@/components/price";

function dot(rank: string) {
  const name = rank.toLowerCase();
  if (/iron|herald|rookie|bronze|silver i\b|0–/.test(name)) return "bg-stone-400";
  if (/silver|guardian|crusader/.test(name)) return "bg-slate-400";
  if (/gold|archon|nova/.test(name)) return "bg-amber-400";
  if (/platinum|legend|emerald|5,000/.test(name)) return "bg-cyan-500";
  if (/diamond|ancient|10,000|15,000/.test(name)) return "bg-violet-500";
  if (/ascendant|divine|immortal|master|grandmaster|celestial|20,000|25,000/.test(name)) return "bg-fuchsia-500";
  return "bg-rose-500";
}

export function Configurator({ offer }: { offer: Offer }) {
  const router = useRouter();
  const params = useSearchParams();
  const cart = useCart();
  const editing = cart.items.find((item) => item.id === params.get("edit"));
  const [current, setCurrent] = useState(editing?.current ?? offer.ranks[0] ?? "");
  const [desired, setDesired] = useState(
    editing?.desired ?? offer.ranks[Math.min(3, offer.ranks.length - 1)] ?? "",
  );
  const [amount, setAmount] = useState(editing?.amount ?? offer.countMin);
  const [region, setRegion] = useState(editing?.region ?? "North America");
  const [queue, setQueue] = useState(editing?.queue ?? offer.queues[0] ?? "");
  const [addons, setAddons] = useState<string[]>(editing?.addons ?? []);

  const price = useMemo(
    () => examplePrice(offer, { current, desired, amount, addons }),
    [offer, current, desired, amount, addons],
  );
  const ready = offer.mode === "count" || price > 0;

  function toggle(id: string) {
    setAddons((currentAddons) =>
      currentAddons.includes(id) ? currentAddons.filter((item) => item !== id) : [...currentAddons, id],
    );
  }

  function add() {
    if (!ready) return;
    const summary =
      offer.mode === "ranks"
        ? `${current} → ${desired} · ${queue}`
        : `${amount} ${offer.service.unit.replace("per ", "")} · ${queue}`;
    cart.addItem({
      id: editing?.id,
      current: offer.mode === "ranks" ? current : undefined,
      desired: offer.mode === "ranks" ? desired : undefined,
      amount: offer.mode === "count" ? amount : undefined,
      gameSlug: offer.game.slug,
      gameName: offer.game.name,
      serviceSlug: offer.slug,
      serviceName: offer.service.name,
      summary,
      region,
      queue,
      addons,
      exampleAud: price,
      priceRef: { type: "configurator", gameSlug: offer.game.slug, serviceSlug: offer.slug, current, desired, amount, addons },
    });
    router.push("/cart");
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-36 md:pb-10">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
        <p className="text-sm font-semibold text-[#c4b5fd]">{offer.game.name}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{offer.service.name}</h1>
        <p className="mt-2 max-w-xl text-sm text-[#c5ced6]">{offer.service.blurb}</p>
      </div>

      <div className="mt-5 space-y-4">
        {offer.mode === "ranks" ? (
          <section className="rounded-3xl border border-border bg-[rgba(255,255,255,0.045)] p-4 shadow-sm">
            <h2 className="text-lg font-bold">Select your ranks</h2>
            <label className="mt-4 block text-sm font-medium" htmlFor="current-rank">
              Current rank
            </label>
            <RankSelect id="current-rank" value={current} ranks={offer.ranks} onChange={setCurrent} />
            <label className="mt-4 block text-sm font-medium" htmlFor="desired-rank">
              Desired rank
            </label>
            <RankSelect id="desired-rank" value={desired} ranks={offer.ranks} onChange={setDesired} />
            {!ready ? (
              <p className="mt-3 text-sm text-destructive">Choose a goal above the current rank.</p>
            ) : null}
          </section>
        ) : (
          <section className="rounded-3xl border border-border bg-[rgba(255,255,255,0.045)] p-4 shadow-sm">
            <h2 className="text-lg font-bold">{offer.countLabel}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Starting rate uses <Price aud={offer.service.exampleFromAud} /> {offer.service.unit}.
            </p>
            <input
              type="range"
              min={offer.countMin}
              max={offer.countMax}
              value={amount}
              onChange={(event) => setAmount(Number(event.target.value))}
              className="mt-4 w-full accent-[#c4b5fd]"
              aria-label={offer.countLabel}
            />
            <p className="text-sm font-semibold">
              {amount} {offer.service.unit.replace("per ", "")}
            </p>
          </section>
        )}

        <section className="rounded-3xl border border-border bg-[rgba(255,255,255,0.045)] p-4 shadow-sm">
          <label className="block text-sm font-medium" htmlFor="region">
            Region
          </label>
          <select
            id="region"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className="mt-2 h-12 w-full rounded-2xl border border-border bg-[rgba(255,255,255,0.045)] px-3 text-sm"
          >
            {regions.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <label className="mt-4 block text-sm font-medium" htmlFor="queue">
            Queue
          </label>
          <select
            id="queue"
            value={queue}
            onChange={(event) => setQueue(event.target.value)}
            className="mt-2 h-12 w-full rounded-2xl border border-border bg-[rgba(255,255,255,0.045)] px-3 text-sm"
          >
            {offer.queues.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </section>

        <section className="rounded-3xl border border-border bg-[rgba(255,255,255,0.045)] p-4 shadow-sm">
          <h2 className="text-lg font-bold">Add-ons</h2>
          <ul className="mt-3 divide-y divide-border">
            {offer.addons.map((addon) => {
              const on = addons.includes(addon.id);
              return (
                <li key={addon.id} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="block text-sm font-semibold">{addon.name}</span>
                    <span className="block text-xs text-muted-foreground">{addon.detail}</span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => toggle(addon.id)}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)]" : "bg-[#2a3140]"}`}
                  >
                    <span
                      className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition ${on ? "left-5" : "left-0.5"}`}
                    />
                    <span className="sr-only">{addon.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-border bg-[#0b0d14]/95 p-3 backdrop-blur md:bottom-0">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <button
            type="button"
            disabled={!ready}
            onClick={add}
            className="h-12 flex-1 rounded-2xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-semibold text-[#ffffff] disabled:opacity-40"
          >
            {editing ? "Update cart" : "Add to cart"}
          </button>
          <div className="min-w-28 rounded-2xl bg-[rgba(255,255,255,0.06)] px-3 py-2 text-right">
            <p className="text-[0.65rem] font-semibold tracking-wide text-[#c4b5fd] uppercase">Example</p>
            <p className="text-sm font-bold"><Price aud={price} /></p>
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-muted-foreground">
          This price is set by the site. A booster is assigned after you order.{" "}
          <Link href={`/games/${offer.game.slug}`} className="underline">
            All {offer.game.name} services
          </Link>
        </p>
      </div>
    </div>
  );
}

function RankSelect({
  id,
  value,
  ranks,
  onChange,
}: {
  id: string;
  value: string;
  ranks: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative mt-2">
      <span className={`absolute top-1/2 left-3 size-2.5 -translate-y-1/2 rounded-full ${dot(value)}`} />
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-border bg-[rgba(255,255,255,0.045)] pr-3 pl-8 text-sm"
      >
        {ranks.map((rank) => (
          <option key={rank}>{rank}</option>
        ))}
      </select>
    </div>
  );
}
