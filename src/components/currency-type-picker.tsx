"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import {
  OTHER_CURRENCY_LABEL,
  OTHER_CURRENCY_TYPE,
  cleanCurrencyName,
  currencyTypesFor,
  defaultCurrencyType,
  listedCurrencyType,
  type ListingSpec,
} from "@/lib/game-schemas";

const inputClass = "h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white";

export function CurrencyTypePicker({
  gameSlug,
  value,
  onChange,
}: {
  gameSlug: string;
  value: ListingSpec;
  onChange: (next: ListingSpec) => void;
}) {
  const types = currencyTypesFor(gameSlug);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [seenSlug, setSeenSlug] = useState(gameSlug);
  const root = useRef<HTMLDivElement>(null);
  if (seenSlug !== gameSlug) {
    setSeenSlug(gameSlug);
    setOpen(false);
    setQuery("");
  }
  const listed = listedCurrencyType(gameSlug, value.currencyUnit);
  const other = Boolean(value.currencyOther) || (!listed && Boolean(cleanCurrencyName(value.currencyUnit)) && !listedCurrencyType(gameSlug, value.currencyUnit));
  const selected = other ? OTHER_CURRENCY_TYPE : listed || defaultCurrencyType(gameSlug);
  const closedLabel = other ? OTHER_CURRENCY_TYPE : selected;
  const hits = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return types.filter((item) => !needle || item.toLowerCase().includes(needle));
  }, [query, types]);
  const showOther = !query.trim() || OTHER_CURRENCY_LABEL.toLowerCase().includes(query.trim().toLowerCase()) || OTHER_CURRENCY_TYPE.toLowerCase().includes(query.trim().toLowerCase());

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(next: string) {
    if (next === OTHER_CURRENCY_TYPE) {
      onChange({ ...value, currencyOther: true, currencyUnit: other ? cleanCurrencyName(value.currencyUnit) : "" });
    } else {
      onChange({ ...value, currencyOther: false, currencyUnit: next });
    }
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={root} className="sm:col-span-2">
      <p className="text-xs font-semibold text-[#8b98a5]">Currency type</p>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`${inputClass} mt-2 flex items-center justify-between text-left`}
      >
        <span>{closedLabel}</span>
        <ChevronDown className="size-4 text-[#8b98a5]" aria-hidden="true" />
      </button>
      {open ? (
        <div className="mt-2 rounded-xl border border-white/10 bg-[#0b0d14] p-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search currencies"
            className="h-10 w-full rounded-lg border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-sm text-white"
          />
          <ul className="mt-2 grid max-h-72 grid-cols-2 gap-1 overflow-y-auto" role="listbox" aria-label="Currency type">
            {hits.map((item) => {
              const on = !other && item === selected;
              return (
                <li key={item}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => choose(item)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm ${on ? "bg-[rgba(139,92,246,0.28)] text-white" : "text-white hover:bg-white/5"}`}
                  >
                    <span>{item}</span>
                    {on ? <Check className="size-4 shrink-0 text-[#c4b5fd]" aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
            {showOther ? (
              <li className="col-span-2">
                <button
                  type="button"
                  role="option"
                  aria-selected={other}
                  onClick={() => choose(OTHER_CURRENCY_TYPE)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm ${other ? "bg-[rgba(139,92,246,0.28)] text-white" : "text-white hover:bg-white/5"}`}
                >
                  <span>{OTHER_CURRENCY_LABEL}</span>
                  {other ? <Check className="size-4 shrink-0 text-[#c4b5fd]" aria-hidden="true" /> : null}
                </button>
              </li>
            ) : null}
          </ul>
          <p className="mt-2 px-1 text-xs text-[#8b98a5]">{types.length} currencies listed. Anything else can be sold with Other.</p>
        </div>
      ) : null}
      {other ? (
        <label className="mt-3 block text-xs font-semibold text-[#8b98a5]">
          Currency name
          <input
            value={value.currencyUnit ?? ""}
            onChange={(event) => onChange({ ...value, currencyOther: true, currencyUnit: event.target.value })}
            placeholder="e.g. Gemcutter's Prism"
            maxLength={60}
            className={`${inputClass} mt-2`}
          />
        </label>
      ) : null}
      <p className="mt-2 text-xs text-[#8b98a5]">
        Choose the currency you are selling. Not in the list? Pick <span className="font-semibold text-white">Other</span> and type its name.
      </p>
    </div>
  );
}
