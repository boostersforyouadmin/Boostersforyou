"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { discordInviteUrl } from "@/components/discord-invite";
import { Price } from "@/components/price";
import { useCart } from "@/lib/cart";
import { usdToAud } from "@/lib/currency";
import { buildSchedule, type ScheduleSlot } from "@/lib/catalogue-schedule";
import type { CatalogueService, GameCatalogue, OptionChoice, OptionGroup } from "@/lib/game-catalogue";

type Extra = { key: string; label: string; choice: OptionChoice };

export function ServiceOffer({ game, service }: { game: GameCatalogue; service: CatalogueService }) {
  const cart = useCart();
  const router = useRouter();
  const groups = service.optionGroups ?? [];
  const regions = service.regions.length ? service.regions : ["US"];
  const [region, setRegion] = useState(regions[0]);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [extrasOn, setExtrasOn] = useState<Record<string, boolean>>({});
  const [slotId, setSlotId] = useState("");
  const [tab, setTab] = useState<"today" | "tomorrow" | "date">("today");
  const [dateKey, setDateKey] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [todayKey, setTodayKey] = useState("");
  const zone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const slots = useMemo(() => (service.schedule ? buildSchedule(service.schedule) : []), [service.schedule]);
  const days = useMemo(() => groupDays(slots, zone), [slots, zone]);
  const tomorrowKey = todayKey ? shiftKey(todayKey, 1) : "";

  useEffect(() => {
    setTodayKey(dayKey(new Date(), zone));
  }, [zone]);
  const laterDays = days.filter((day) => day.key !== todayKey && day.key !== tomorrowKey);
  const activeKey = tab === "today" ? todayKey : tab === "tomorrow" ? tomorrowKey : dateKey;
  const daySlots = days.find((day) => day.key === activeKey)?.slots ?? [];
  const slot = slots.find((item) => item.id === slotId);
  const extras = useMemo(() => collectExtras(groups), [groups]);
  const ranges = useMemo(() => collectRanges(service.notes ?? []), [service.notes]);
  const [rangeValues, setRangeValues] = useState<Record<string, { from: number; to: number }>>({});
  const core = useMemo(() => visibleCore(groups, picked), [groups, picked]);
  const hasOwnRegion = core.some((group) => isRegionGroup(group));
  const chosen = core.map((group) => selectedChoice(group, picked));
  const chosenExtras = extras.filter((extra) => extrasOn[extra.key]).map((extra) => extra.choice);
  const quote = core.some((group) => {
    const choice = selectedChoice(group, picked);
    return choice.mode === "quote" && group.choices.some((item) => item.mode === "add" || item.mode === "package" || item.mode === "included");
  }) || chosenExtras.some((choice) => choice.mode === "quote");
  const totalUsd = priceOf(service.priceFromUsd ?? 0, [...chosen, ...chosenExtras]);
  const needsTime = Boolean(service.schedule && slots.length > 0 && !slot);
  const raidSlot = /raid/i.test(`${service.name} ${(service.pills ?? []).join(" ")}`);
  const slotTitle = raidSlot ? "Select raid slot" : "Select a time";
  const slotHint = raidSlot ? "Select a raid time" : "Select a time";
  const highlights = (service.pills ?? []).filter((pill) => pill && !/live schedule|sale|%|black friday/i.test(pill)).slice(0, 4);

  useEffect(() => {
    if (!openId) return;
    function close(event: MouseEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-option-menu]")) return;
      setOpenId(null);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [openId]);

  function choose(group: OptionGroup, choiceId: string) {
    setPicked((current) => ({ ...current, [group.id]: choiceId }));
    setOpenId(null);
  }

  function toggleExtra(key: string) {
    setExtrasOn((current) => ({ ...current, [key]: !current[key] }));
  }

  function showTab(next: "today" | "tomorrow" | "date") {
    setTab(next);
    setSlotId("");
  }

  function add(next: "cart" | "checkout") {
    if (needsTime) return;
    const rangeLabels = ranges.map((range) => {
      const value = rangeValues[range.key] ?? { from: range.min, to: range.max };
      return `${range.label} ${value.from}–${value.to}`;
    });
    const labels = [...chosen.map((choice) => displayLabel(choice.label)), ...chosenExtras.map((choice) => displayLabel(choice.label)), ...rangeLabels];
    const summary = [service.name, region, ...labels, slot ? formatWhen(slot.start, zone) : ""].filter(Boolean).join(" · ");
    cart.addItem({
      gameSlug: game.slug,
      gameName: game.name,
      serviceSlug: service.slug,
      serviceName: service.name,
      summary,
      region,
      queue: labels[0] ?? "Standard",
      addons: chosenExtras.map((choice) => displayLabel(choice.label)),
      schedule: slot ? `${formatWhen(slot.start, zone)} (${slot.windowLabel})` : undefined,
      exampleAud: usdToAud(totalUsd),
      priceRef: { type: "catalogue", gameSlug: game.slug, serviceSlug: service.slug, choiceIds: [...chosen, ...chosenExtras].map((choice) => choice.id) },
    });
    router.push(next === "checkout" ? "/checkout" : "/cart");
  }

  return (
    <article className="mx-auto w-full max-w-xl px-4 py-6 pb-36 md:pb-10">
      <p className="text-sm text-[#c5ced6]">
        <Link href={`/games/${game.slug}`} className="text-[#c4b5fd] hover:underline">{game.name}</Link>
        <span aria-hidden="true"> / </span>
        {service.name}
      </p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{service.name}</h1>
      {highlights.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {highlights.map((pill) => (
            <li key={pill} className="rounded-full border border-[#c4b5fd]/40 px-2.5 py-1 text-xs font-semibold text-[#c4b5fd]">{pill}</li>
          ))}
        </ul>
      ) : null}
      <div className="relative mt-4 h-48 overflow-hidden rounded-2xl sm:h-60">
        <Image src={service.image} alt="" fill priority sizes="(max-width: 640px) 100vw, 36rem" className="object-cover" />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d14] via-[#0b0d14]/20 to-[#0b0d14]/30" />
      </div>

      {hasOwnRegion ? null : (
        <section className="mt-5">
          <h2 className="text-sm font-semibold text-[#c5ced6]">Region</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {regions.map((item) => (
              <Pill key={item} active={item === region} onClick={() => setRegion(item)}>{item}</Pill>
            ))}
          </div>
        </section>
      )}

      {core.map((group) => {
        const current = selectedChoice(group, picked);
        const dropdown = controlFor(group) === "dropdown";
        const body = dropdown ? (
          <OptionMenu
            open={openId === group.id}
            onToggle={() => setOpenId((value) => (value === group.id ? null : group.id))}
            current={current}
            choices={group.choices}
            onPick={(choiceId) => choose(group, choiceId)}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {group.choices.map((choice) => (
              <Pill key={choice.id} active={choice.id === current.id} onClick={() => choose(group, choice.id)}>
                {displayLabel(choice.label)} <ChoicePrice choice={choice} quoteLabel={false} />
              </Pill>
            ))}
          </div>
        );
        return (
          <section key={group.id} className="mt-5">
            <h2 className="text-sm font-semibold text-[#c5ced6]">{groupHeading(group)}</h2>
            <div className={isLoot(group) ? "mt-2 rounded-xl border border-[#c4b5fd]/70 bg-[#102228] p-2" : "mt-2"}>{body}</div>
          </section>
        );
      })}

      {ranges.length ? (
        <div className="mt-6 space-y-4">
          {ranges.map((range) => {
            const value = rangeValues[range.key] ?? { from: range.min, to: range.max };
            const span = range.dual ? "Current and desired" : "Amount";
            return (
              <section key={range.key}>
                <h2 className="text-sm font-semibold text-[#c5ced6]">{range.label}</h2>
                {range.dual ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className="text-xs font-semibold text-[#c5ced6]">
                      From
                      <input type="number" min={range.min} max={range.max} value={value.from} onChange={(event) => setRangeValues((current) => ({ ...current, [range.key]: { from: clamp(Number(event.target.value), range.min, value.to), to: value.to } }))} className="mt-1 h-11 w-full rounded-lg border border-white/15 bg-[#0b0d14] px-3 text-sm font-semibold text-white" />
                    </label>
                    <label className="text-xs font-semibold text-[#c5ced6]">
                      To
                      <input type="number" min={range.min} max={range.max} value={value.to} onChange={(event) => setRangeValues((current) => ({ ...current, [range.key]: { from: value.from, to: clamp(Number(event.target.value), value.from, range.max) } }))} className="mt-1 h-11 w-full rounded-lg border border-white/15 bg-[#0b0d14] px-3 text-sm font-semibold text-white" />
                    </label>
                  </div>
                ) : (
                  <label className="mt-2 block text-xs font-semibold text-[#c5ced6]">
                    {span}: {value.to}
                    <input type="range" min={range.min} max={range.max} value={value.to} onChange={(event) => setRangeValues((current) => ({ ...current, [range.key]: { from: range.min, to: Number(event.target.value) } }))} className="mt-2 w-full accent-[#c4b5fd]" />
                  </label>
                )}
              </section>
            );
          })}
        </div>
      ) : null}

      {extras.length ? (
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-white">Additional options</h2>
          <ul className="mt-2 divide-y divide-white/10 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)]">
            {extras.map((extra) => {
              const on = Boolean(extrasOn[extra.key]);
              return (
                <li key={extra.key}>
                  <button type="button" aria-pressed={on} onClick={() => toggleExtra(extra.key)} className="flex w-full cursor-pointer items-center gap-3 px-3 py-3 text-left">
                    <span className={`grid size-5 shrink-0 place-items-center rounded border ${on ? "border-[#c4b5fd] bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border-white/30 text-transparent"}`} aria-hidden="true">✓</span>
                    <span className="min-w-0 flex-1 text-sm font-semibold text-white">{extra.label}</span>
                    <span className="shrink-0 text-sm font-semibold text-[#c5ced6]"><ChoicePrice choice={extra.choice} plus /></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {service.schedule && slots.length ? (
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-white">{slotTitle}</h2>
          <div className="mt-2 flex gap-2">
            <Pill active={tab === "today"} onClick={() => showTab("today")}>Today</Pill>
            <Pill active={tab === "tomorrow"} onClick={() => showTab("tomorrow")}>Tomorrow</Pill>
            {laterDays.length ? <Pill active={tab === "date"} onClick={() => showTab("date")}>Choose date</Pill> : null}
          </div>
          {tab === "date" ? (
            <select
              value={dateKey}
              onChange={(event) => {
                setDateKey(event.target.value);
                setSlotId("");
              }}
              className="mt-3 h-11 w-full cursor-pointer rounded-lg border border-white/15 bg-[#0b0d14] px-3 text-sm font-semibold text-white"
              aria-label="Choose date"
            >
              <option value="">Choose a date</option>
              {laterDays.map((day) => (
                <option key={day.key} value={day.key}>{day.label}</option>
              ))}
            </select>
          ) : null}
          {activeKey ? (
            daySlots.length ? (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {daySlots.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === slotId}
                    onClick={() => setSlotId(item.id)}
                    className={`cursor-pointer rounded-lg px-2 py-2 text-center text-sm font-semibold ${item.id === slotId ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border border-white/15 text-white"}`}
                  >
                    {formatTime(item.start, zone)}
                    <span className="mt-0.5 block text-[0.65rem] font-medium opacity-80">{item.windowLabel}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#c5ced6]">No times left on this day.</p>
            )
          ) : null}
          <p className="mt-3 text-sm text-[#c5ced6]">
            Can&apos;t find a time?{" "}
            <a href={discordInviteUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#c4b5fd] hover:underline">Chat with us</a>
          </p>
        </section>
      ) : null}

      <section className="mt-6 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
        <p className="text-sm text-[#c5ced6]">Total</p>
        <p className="mt-1 text-4xl font-extrabold tracking-tight text-white">
          <Price usd={totalUsd} />
          {quote ? <span className="ml-2 text-base font-semibold text-[#c5ced6]">+ quote</span> : null}
        </p>
        <p className="mt-1 text-sm text-[#c5ced6]">Delivery · {service.estimate}</p>
        {needsTime ? <p className="mt-3 text-sm font-semibold text-amber-300">{slotHint}</p> : null}
        <button type="button" onClick={() => add("cart")} disabled={needsTime} className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-[#ffffff] disabled:cursor-not-allowed disabled:opacity-50">
          Add to cart
        </button>
        <button type="button" onClick={() => add("checkout")} disabled={needsTime} className="mt-2 h-11 w-full cursor-pointer rounded-xl border border-[#c4b5fd]/60 text-sm font-bold text-[#c4b5fd] disabled:cursor-not-allowed disabled:opacity-50">
          Buy now
        </button>
        <p className="mt-3 text-sm leading-6 text-[#c5ced6]">This price is set by the site. A booster is assigned after you order.</p>
        <PayMarks />
      </section>

      <section className="mt-8">
        <p className="text-sm leading-6 text-[#c5ced6]">{service.summary}</p>
        <h2 className="mt-6 text-lg font-extrabold text-white">What you get</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#c5ced6]">{service.whatYouGet.map((item) => <li key={item}>{item}</li>)}</ul>
        <h2 className="mt-6 text-lg font-extrabold text-white">How it works</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[#c5ced6]">{service.howItWorks.map((item) => <li key={item}>{item}</li>)}</ol>
        {service.requirements.length ? (
          <>
            <h2 className="mt-6 text-lg font-extrabold text-white">Requirements</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#c5ced6]">{service.requirements.map((item) => <li key={item}>{item}</li>)}</ul>
          </>
        ) : null}
        {service.faq.length ? (
          <>
            <h2 className="mt-6 text-lg font-extrabold text-white">FAQ</h2>
            {service.faq.map((item) => (
              <details key={item.q} className="mt-2 rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 py-2">
                <summary className="cursor-pointer font-semibold text-white">{item.q}</summary>
                <p className="mt-2 text-sm text-[#c5ced6]">{item.a}</p>
              </details>
            ))}
          </>
        ) : null}
      </section>

      <div className="fixed inset-x-0 bottom-16 z-40 border-t border-white/10 bg-[#0b0d14]/95 p-3 backdrop-blur md:hidden">
        {needsTime ? <p className="mb-2 text-center text-xs font-semibold text-amber-300">{slotHint}</p> : null}
        <button type="button" onClick={() => add("cart")} disabled={needsTime} className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-bold text-[#ffffff] disabled:cursor-not-allowed disabled:opacity-50">
          Add to cart – <Price usd={totalUsd} />
        </button>
      </div>
    </article>
  );
}

function OptionMenu({
  open,
  onToggle,
  current,
  choices,
  onPick,
}: {
  open: boolean;
  onToggle: () => void;
  current: OptionChoice;
  choices: OptionChoice[];
  onPick: (choiceId: string) => void;
}) {
  return (
    <div className="relative" data-option-menu="">
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/15 bg-[#0b0d14] px-3 py-3 text-left">
        <span className="font-semibold text-white">{displayLabel(current.label)}</span>
        <span className="flex items-center gap-2 text-sm font-semibold text-[#c5ced6]">
          <ChoicePrice choice={current} />
          <span aria-hidden="true" className="text-[#c4b5fd]">{open ? "▴" : "▾"}</span>
        </span>
      </button>
      {open ? (
        <ul className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-[#c4b5fd]/50 bg-[rgba(255,255,255,0.045)] shadow-2xl">
          {choices.map((choice) => (
            <li key={choice.id}>
              <button type="button" onClick={() => onPick(choice.id)} className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-3 text-left text-sm font-semibold ${choice.id === current.id ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "text-white hover:bg-white/5"}`}>
                <span>{displayLabel(choice.label)}</span>
                <ChoicePrice choice={choice} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold ${active ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border border-white/15 bg-[rgba(255,255,255,0.045)] text-white"}`}>
      {children}
    </button>
  );
}

function ChoicePrice({ choice, plus = false, quoteLabel = true }: { choice: OptionChoice; plus?: boolean; quoteLabel?: boolean }) {
  if (choice.mode === "quote") return quoteLabel ? <span>Quote</span> : null;
  if (choice.mode === "percent" && choice.priceUsd != null) return <span>{plus ? "+" : ""}{choice.priceUsd}%</span>;
  if (choice.priceUsd == null || choice.priceUsd === 0 || choice.mode === "included") return plus ? null : null;
  return <span>{plus ? "+" : ""}<Price usd={Math.abs(choice.priceUsd)} /></span>;
}

function PayMarks() {
  const marks = ["Visa", "Mastercard", "Amex", "PayPal", "Apple Pay", "GPay"];
  return (
    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Payment methods">
      {marks.map((mark) => (
        <li key={mark} className="rounded border border-white/15 px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wide text-[#8b98a5]">{mark}</li>
      ))}
    </ul>
  );
}

function priceOf(base: number, choices: OptionChoice[]) {
  let add = 0;
  let percent = 0;
  let packagePrice: number | null = null;
  for (const choice of choices) {
    if (choice.mode === "package" && choice.priceUsd != null) packagePrice = choice.priceUsd;
    if (choice.mode === "add" && choice.priceUsd != null) add += choice.priceUsd;
    if (choice.mode === "percent" && choice.priceUsd != null) percent += choice.priceUsd;
  }
  const start = packagePrice ?? base;
  return Math.max(0, (start + add) * (1 + percent / 100));
}

function selectedChoice(group: OptionGroup, picked: Record<string, string>) {
  return group.choices.find((choice) => choice.id === picked[group.id]) ?? group.choices[0];
}

function controlFor(group: OptionGroup) {
  const label = `${group.label} ${groupHeading(group)}`;
  if (/region|platform|server|realm|data center/i.test(label) && group.choices.length <= 12) return "pills";
  const longLabel = group.choices.some((choice) => displayLabel(choice.label).length > 28);
  if (group.choices.length > 4 || (group.choices.length > 3 && longLabel)) return "dropdown";
  if (/loot|rank/i.test(label) && group.choices.length > 3) return "dropdown";
  return "pills";
}

function visibleCore(groups: OptionGroup[], picked: Record<string, string>) {
  const singles = groups.filter((group) => group.kind === "single" && group.choices.length > 0 && !isClutter(group));
  const unique: OptionGroup[] = [];
  const seen = new Set<string>();
  for (const group of singles) {
    const key = isLoot(group) ? "loot" : `${familyKey(group)}::${group.choices.map((choice) => norm(displayLabel(choice.label))).join("|")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(group);
  }
  const collapsed: OptionGroup[] = [];
  const best = new Map<string, OptionGroup>();
  for (const group of unique) {
    const key = isLoot(group) ? "loot" : familyKey(group);
    const previous = best.get(key);
    if (!previous) {
      best.set(key, group);
      collapsed.push(group);
    } else if (group.choices.length > previous.choices.length) {
      collapsed[collapsed.indexOf(previous)] = group;
      best.set(key, group);
    }
  }
  const selectors = collapsed.filter((group) => isSelector(group, collapsed));
  const active = selectors.map((group) => ({ group, label: selectedChoice(group, picked).label }));
  return collapsed.filter((group) => !suppressed(group, active));
}

function isSelector(group: OptionGroup, groups: OptionGroup[]) {
  if (/loot|class/i.test(group.label)) return true;
  const tokens = group.choices.map((choice) => norm(displayLabel(choice.label))).filter((token) => token.length >= 4);
  return groups.some((other) => other.id !== group.id && tokens.some((token) => norm(other.label).includes(token)));
}

function suppressed(group: OptionGroup, selectors: { group: OptionGroup; label: string }[]) {
  const name = norm(group.label);
  for (const selector of selectors) {
    if (selector.group.id === group.id) continue;
    const selected = norm(displayLabel(selector.label));
    let mentions = false;
    let mentionsSelected = false;
    for (const choice of selector.group.choices) {
      const token = norm(displayLabel(choice.label));
      if (token.length < 4 || !name.includes(token)) continue;
      mentions = true;
      if (token === selected || selected.includes(token)) mentionsSelected = true;
    }
    if (mentions && !mentionsSelected) return true;
    const linked = selector.group.choices.filter((choice) => links(group.label, choice.label));
    if (linked.length && !linked.some((choice) => norm(displayLabel(choice.label)) === selected)) return true;
    const groupNumbers = [...group.label.matchAll(/\d{2,}/g)].map((match) => match[0]);
    if (groupNumbers.length) {
      const selectedNumbers = new Set([...selector.label.matchAll(/\d{2,}/g)].map((match) => match[0]));
      const choiceNumbers = selector.group.choices.flatMap((choice) => [...choice.label.matchAll(/\d{2,}/g)].map((match) => match[0]));
      if (groupNumbers.some((number) => choiceNumbers.includes(number) && !selectedNumbers.has(number))) return true;
    }
  }
  return false;
}

function links(groupLabel: string, choiceLabel: string) {
  const group = norm(displayLabel(groupLabel)).replace(/ /g, "");
  const choice = norm(displayLabel(choiceLabel)).replace(/ /g, "");
  if (group.length >= 4 && (choice.includes(group) || group.includes(choice))) return true;
  const aliases: Record<string, string> = { ars: "assault", smgs: "smg", lmgs: "lmg" };
  const hint = aliases[group];
  return Boolean(hint && choice.includes(hint));
}

function isRegionGroup(group: OptionGroup) {
  return /region|platform|server|realm|data center/i.test(`${group.label} ${groupHeading(group)}`);
}

function collectRanges(notes: string[]) {
  const ranges: { key: string; label: string; min: number; max: number; dual: boolean }[] = [];
  const seen = new Set<string>();
  for (const note of notes) {
    const match = note.match(/^(.*?):\s*(\d+)\s*[–-]\s*(\d+)\s*$/);
    if (!match) continue;
    let label = displayLabel(match[1]).replace(/[-_][A-Za-z0-9]*\d[A-Za-z0-9]*/g, " ");
    label = tidy(label.replace(/[-_]+/g, " "));
    const min = Number(match[2]);
    const max = Number(match[3]);
    if (!label || max < min) continue;
    const key = `${norm(label)}:${min}-${max}`;
    if (seen.has(key)) continue;
    seen.add(key);
    ranges.push({ key, label: label.charAt(0).toUpperCase() + label.slice(1), min, max, dual: /current|desired|level|rank|rr/i.test(label) });
  }
  return ranges;
}

function clamp(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function collectExtras(groups: OptionGroup[]) {
  const extras: Extra[] = [];
  const seen = new Set<string>();
  for (const group of groups) {
    if (group.kind !== "multi") continue;
    for (const choice of group.choices) {
      const label = displayLabel(choice.label || group.label);
      const key = norm(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      extras.push({ key, label, choice });
    }
  }
  return extras;
}

function isLoot(group: OptionGroup) {
  return /^\s*loot\b/i.test(group.label);
}

function isClutter(group: OptionGroup) {
  const label = group.label.trim().toLowerCase();
  return label === "free" || label === "info";
}

function familyKey(group: OptionGroup) {
  if (isLoot(group)) return "loot";
  return norm(groupHeading(group)) || group.id;
}

function tidy(label: string) {
  return label
    .replace(/\b[b-df-hj-np-tv-z]{4,}\b/gi, " ")
    .replace(/\b[A-Za-z]*[a-z][A-Z][A-Za-z]*\b/g, " ")
    .replace(/\b(?=(?:.*[A-Z]){2,})[A-Za-z]{3,6}\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function groupHeading(group: OptionGroup) {
  if (/region/i.test(group.label)) return "Region";
  let text = displayLabel(group.label);
  text = text.replace(/[-_][A-Za-z0-9]*\d[A-Za-z0-9]*/g, " ");
  text = text.replace(/[-_][A-Z][A-Za-z0-9]{2,}/g, " ");
  text = text.replace(/^(radio|dropdown|checkbox|select)\b/i, "");
  text = text.replace(/[-_]+/g, " ");
  text = tidy(text);
  if (/number of bosses/i.test(text)) text = "Number of bosses";
  if (/boost.?method|^method\b/i.test(text)) text = "Boost method";
  if (!text) return "Options";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function displayLabel(label: string) {
  return label
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+at\s+\d+%\s*off/gi, "")
    .replace(/\b(black friday|sale)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function norm(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function dayKey(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function shiftKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function groupDays(slots: ScheduleSlot[], timeZone: string) {
  const groups = new Map<string, { key: string; label: string; slots: ScheduleSlot[] }>();
  for (const slot of slots) {
    const key = dayKey(new Date(slot.start), timeZone);
    const label = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(slot.start));
    const group = groups.get(key) ?? { key, label, slots: [] };
    group.slots.push(slot);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function formatTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

function formatWhen(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}
