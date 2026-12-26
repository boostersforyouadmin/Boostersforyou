"use client";

import { Check, ChevronDown, Clock } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import {
  DEFAULT_CUSTOM_AMOUNT,
  DEFAULT_CUSTOM_UNIT,
  DELIVERY_UNITS,
  PRESET_DELIVERY_TIMES,
  customDurationError,
  formatCustomDeliveryTime,
  parseCustomAmount,
  parseDeliveryTime,
  type DeliveryUnit,
} from "@/lib/delivery-time";

const CUSTOM = "Custom";

type Choice = (typeof PRESET_DELIVERY_TIMES)[number] | typeof CUSTOM;

function choiceFromValue(value: string): { choice: Choice; amount: string; unit: DeliveryUnit } {
  const parsed = parseDeliveryTime(value);
  if (parsed?.kind === "custom") return { choice: CUSTOM, amount: String(parsed.amount), unit: parsed.unit };
  if (parsed?.kind === "preset") return { choice: parsed.value as Choice, amount: String(DEFAULT_CUSTOM_AMOUNT), unit: DEFAULT_CUSTOM_UNIT };
  return { choice: PRESET_DELIVERY_TIMES[1], amount: String(DEFAULT_CUSTOM_AMOUNT), unit: DEFAULT_CUSTOM_UNIT };
}

export function DeliveryTimeField({
  label,
  value,
  onChange,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  compact?: boolean;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const initial = choiceFromValue(value);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice>(initial.choice);
  const [amount, setAmount] = useState(initial.amount);
  const [unit, setUnit] = useState<DeliveryUnit>(initial.unit);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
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

  function choose(next: Choice) {
    setChoice(next);
    setOpen(false);
    if (next === CUSTOM) {
      const parsed = parseCustomAmount(amount) ?? DEFAULT_CUSTOM_AMOUNT;
      const nextUnit = unit || DEFAULT_CUSTOM_UNIT;
      setAmount(String(parsed));
      setUnit(nextUnit);
      onChange(formatCustomDeliveryTime(parsed, nextUnit));
      return;
    }
    onChange(next);
  }

  function updateCustom(nextAmount: string, nextUnit: DeliveryUnit) {
    setAmount(nextAmount);
    setUnit(nextUnit);
    const parsed = parseCustomAmount(nextAmount);
    if (parsed == null || customDurationError(nextAmount, nextUnit)) {
      onChange("");
      return;
    }
    onChange(formatCustomDeliveryTime(parsed, nextUnit));
  }

  const parsedPreview = parseDeliveryTime(value);
  const preview = parsedPreview?.value || (parseCustomAmount(amount) ? formatCustomDeliveryTime(parseCustomAmount(amount) as number, unit) : "Set a time");
  const triggerClass = compact
    ? "mt-2 flex h-10 w-full items-center justify-between rounded-lg border border-white/10 bg-[#0b0d14] px-2 text-left text-xs text-white"
    : "mt-2 flex h-11 w-full items-center justify-between rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-left text-sm text-white";

  return (
    <div ref={rootRef} className="relative">
      <p className="text-xs font-semibold text-[#8b98a5]">{label}</p>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        className={`${triggerClass} ${open || choice === CUSTOM ? "border-[#8b5cf6]" : ""}`}
      >
        <span>{choice}</span>
        <ChevronDown className="size-4 text-[#8b98a5]" aria-hidden="true" />
      </button>
      {open ? (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-white/10 bg-[#12141c] py-1 shadow-xl">
          {PRESET_DELIVERY_TIMES.map((item) => {
            const selected = choice === item;
            return (
              <li key={item}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => choose(item)}
                  className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm ${selected ? "bg-[rgba(139,92,246,0.28)] text-white" : "text-white hover:bg-white/5"}`}
                >
                  {item}
                  {selected ? <Check className="size-4 text-[#c4b5fd]" aria-hidden="true" /> : null}
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              role="option"
              aria-selected={choice === CUSTOM}
              onClick={() => choose(CUSTOM)}
              className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm ${choice === CUSTOM ? "bg-[rgba(139,92,246,0.28)] text-white" : "text-white hover:bg-white/5"}`}
            >
              <span className="flex items-center gap-2">
                <Clock className="size-4 text-[#c4b5fd]" aria-hidden="true" />
                Custom
              </span>
              <span className="text-xs text-[#8b98a5]">Set your own time, e.g. 45 min or 6 hours</span>
            </button>
          </li>
        </ul>
      ) : null}
      {choice === CUSTOM ? (
        <div className="mt-2 rounded-xl border border-[#8b5cf6]/50 bg-[rgba(139,92,246,0.08)] p-3">
          <div className="flex flex-wrap items-end gap-3">
            <span className="pb-2 text-sm font-semibold text-white">Within</span>
            <label className="min-w-20 flex-1 text-xs font-semibold text-[#8b98a5]">
              Number
              <input
                value={amount}
                onChange={(event) => updateCustom(event.target.value.replace(/[^\d]/g, ""), unit)}
                inputMode="numeric"
                className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white"
              />
            </label>
            <label className="min-w-32 flex-1 text-xs font-semibold text-[#8b98a5]">
              Unit
              <select
                value={unit}
                onChange={(event) => updateCustom(amount, event.target.value as DeliveryUnit)}
                className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white"
              >
                {DELIVERY_UNITS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#8b98a5]">Buyers will see:</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8b5cf6]/60 bg-[rgba(139,92,246,0.18)] px-2.5 py-1 text-xs font-semibold text-[#ddd6fe]">
              <Clock className="size-3.5" aria-hidden="true" />
              {preview}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
