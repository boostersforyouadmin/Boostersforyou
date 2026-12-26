"use client";

import { useState } from "react";

import { CoachingDescriptionEditor } from "@/components/coaching-rich-text";
import { blankOption, newOptionId, type CoachingDraft } from "@/lib/coaching-draft";
import {
  COACHING_MEDIA_MAX,
  coachingDays,
  coachingLanguageSuggestions,
  coachingStyleSuggestions,
  fromPriceUsd,
  optionBookingLabel,
  priceTypeLabel,
  type CoachingMedia,
  type CoachingOption,
  type CoachingPriceType,
} from "@/lib/coaching-listing";

const field = "mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white";
const label = "text-xs font-semibold text-[#a3aebb]";

function ChipEditor({
  values,
  onChange,
  addLabel,
  suggestions,
  tone = "accent",
}: {
  values: string[];
  onChange: (next: string[]) => void;
  addLabel: string;
  suggestions?: string[];
  tone?: "accent" | "plain";
}) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  function add(value: string) {
    const next = value.trim();
    if (!next || values.some((item) => item.toLowerCase() === next.toLowerCase())) return;
    onChange([...values, next]);
    setText("");
    setAdding(false);
  }
  return (
    <div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {values.map((item) => (
          <span key={item} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold ${tone === "plain" ? "border border-white/12 bg-white/[0.05] text-[#e6e9ee]" : "border border-[#c4b5fd]/40 bg-[rgba(139,92,246,0.18)] text-white"}`}>
            {item}
            <button type="button" aria-label={`Remove ${item}`} onClick={() => onChange(values.filter((value) => value !== item))} className="text-sm font-bold text-[#c4b5fd]">×</button>
          </span>
        ))}
        {adding ? (
          <input
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={() => add(text)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add(text);
              }
            }}
            className="h-8 rounded-full border border-dashed border-white/25 bg-transparent px-3 text-[13px] text-white"
          />
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="rounded-full border border-dashed border-white/25 px-3 py-1.5 text-[13px] font-semibold text-[#c4b5fd]">{addLabel}</button>
        )}
      </div>
      {suggestions && suggestions.filter((item) => !values.includes(item)).length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-xs text-[#8b98a5]">Suggestions:</span>
          {suggestions.filter((item) => !values.includes(item)).map((item) => (
            <button key={item} type="button" onClick={() => add(item)} className="rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-[13px] font-medium text-[#c5ced6]">+ {item}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Switch({ on, onToggle, label: text }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" onClick={onToggle} className="inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-[#e6e9ee]">
      <span className={`relative h-[22px] w-[38px] rounded-full ${on ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)]" : "bg-[#2a2f3d]"}`}>
        <span className={`absolute top-[3px] size-4 rounded-full bg-white ${on ? "right-[3px]" : "left-[3px]"}`} />
      </span>
      {text}
    </button>
  );
}

async function readVideoDuration(file: File) {
  return new Promise<number>((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(url);
      resolve(duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    video.src = url;
  });
}

export function CoachingListingFields({
  draft,
  onChange,
  onError,
}: {
  draft: CoachingDraft;
  onChange: (next: CoachingDraft) => void;
  onError: (message: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const patch = (next: Partial<CoachingDraft>) => onChange({ ...draft, ...next });

  async function addFiles(list: FileList | null) {
    if (!list) return;
    const room = COACHING_MEDIA_MAX - draft.media.length;
    const files = Array.from(list).slice(0, room);
    setUploading(true);
    onError("");
    try {
      const added: CoachingMedia[] = [];
      for (const file of files) {
        const video = file.type.startsWith("video/");
        if (video) {
          const duration = await readVideoDuration(file);
          if (duration > 60.5) throw new Error("Video clips can be up to 60 seconds.");
        } else if (file.size > 5 * 1024 * 1024) {
          throw new Error("Each photo must be under 5 MB.");
        }
        const body = new FormData();
        body.set("file", file);
        const response = await fetch("/api/listing-photos", { method: "POST", body });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not upload that file.");
        added.push(video ? { url: payload.url, kind: "video", durationSec: Math.round(await readVideoDuration(file)) || undefined } : { url: payload.url, kind: "photo" });
      }
      patch({ media: [...draft.media, ...added].slice(0, COACHING_MEDIA_MAX) });
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : "Could not upload that file.");
    } finally {
      setUploading(false);
    }
  }

  function moveMedia(from: number, to: number) {
    if (to < 0 || to >= draft.media.length) return;
    const next = [...draft.media];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    patch({ media: next });
  }

  function updateOption(id: string, next: Partial<CoachingOption>) {
    patch({ options: draft.options.map((option) => (option.id === id ? { ...option, ...next } : option)) });
  }

  function moveOption(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.options.length) return;
    const next = [...draft.options];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    patch({ options: next });
  }

  const photos = draft.media.filter((item) => item.kind === "photo").length;
  const videos = draft.media.filter((item) => item.kind === "video").length;

  return (
    <>
      <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
        <h2 className="text-[15px] font-bold text-white">2. Your coaching listing</h2>
        <p className="mt-1.5 text-[13px] leading-[19px] text-[#aab4bf]">Write your own title and describe your coaching in your own words. No preset formats.</p>
        <label className={`mt-4 block ${label}`}>Title
          <input value={draft.title} onChange={(event) => patch({ title: event.target.value })} maxLength={160} required className={`${field} font-medium`} />
        </label>
        <div className="mt-4">
          <p className={label}>Description</p>
          <CoachingDescriptionEditor value={draft.description} onChange={(description) => patch({ description })} />
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
        <h2 className="text-[15px] font-bold text-white">3. Photos & video</h2>
        <p className="mt-1.5 text-[13px] leading-[19px] text-[#aab4bf]">Show your gameplay, achievements, UI setups or VOD review notes. The cover photo is shown on your listing card.</p>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {draft.media.map((item, index) => (
            <div
              key={`${item.url}-${index}`}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragIndex != null) moveMedia(dragIndex, index);
                setDragIndex(null);
              }}
              className="relative aspect-[16/10] overflow-hidden rounded-xl border border-white/12 bg-[#0b0d14]"
            >
              {item.kind === "video" ? <video src={item.url} className="h-full w-full object-cover" muted /> : <img src={item.url} alt="" className="h-full w-full object-cover" />}
              {index === 0 ? <span className="absolute left-2 top-2 rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-white">COVER</span> : null}
              <button type="button" aria-label="Remove" onClick={() => patch({ media: draft.media.filter((_, itemIndex) => itemIndex !== index) })} className="absolute right-2 top-2 grid size-6 place-items-center rounded-full border border-white/20 bg-[rgba(11,13,20,0.78)] text-sm text-white">×</button>
              {index === 0 ? <span className="absolute bottom-2 left-2 rounded-md bg-[rgba(11,13,20,0.72)] px-1.5 py-0.5 text-[11px] font-semibold text-white">⋮⋮ Drag to reorder</span> : null}
              {item.kind === "video" ? (
                <>
                  <span className="absolute inset-0 grid place-items-center"><span className="grid size-10 place-items-center rounded-full border border-white/35 bg-[rgba(11,13,20,0.7)] pl-0.5 text-white">▶</span></span>
                  <span className="absolute bottom-2 left-2 rounded-md bg-[rgba(11,13,20,0.72)] px-1.5 py-0.5 text-[11px] font-bold text-white">Video{item.durationSec ? ` · 0:${String(item.durationSec).padStart(2, "0")}` : ""}</span>
                </>
              ) : null}
            </div>
          ))}
          {draft.media.length < COACHING_MEDIA_MAX ? (
            <label
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void addFiles(event.dataTransfer.files);
              }}
              className="flex aspect-[16/10] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#c4b5fd]/45 bg-[rgba(139,92,246,0.06)] text-center text-[13px] font-bold text-[#c4b5fd]"
            >
              <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple className="sr-only" onChange={(event) => void addFiles(event.target.files)} />
              {uploading ? "Uploading…" : "+ Add photos or video"}
              <small className="text-[11px] font-medium text-[#a3aebb]">or drop files here</small>
            </label>
          ) : null}
        </div>
        <p className="mt-2 text-xs leading-[18px] text-[#a3aebb]">{draft.media.length} of 10 added · JPG, PNG, WebP up to 5 MB · MP4 clips up to 60 seconds · Drag to change the order. {photos} photo{photos === 1 ? "" : "s"}{videos ? ` · ${videos} video` : ""}.</p>
        <label className={`mt-4 block ${label}`}>Video link <span className="font-medium text-[#7d8896]">(optional)</span>
          <input value={draft.videoLink} onChange={(event) => patch({ videoLink: event.target.value })} placeholder="Paste a YouTube or clip link, e.g. a sample VOD review" className={`${field} font-medium`} />
        </label>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
        <h2 className="text-[15px] font-bold text-white">4. About you as a coach</h2>
        <p className="mt-1.5 text-[13px] leading-[19px] text-[#aab4bf]">Type your own details. Suggestions are only shortcuts, and you can add anything.</p>
        <div className="mt-4">
          <p className={label}>Coaching styles you offer <span className="font-medium text-[#7d8896]">(type your own)</span></p>
          <ChipEditor values={draft.styles} onChange={(styles) => patch({ styles })} addLabel="+ Add your own" suggestions={coachingStyleSuggestions} />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <p className={label}>Languages</p>
            <ChipEditor values={draft.languages} onChange={(languages) => patch({ languages })} addLabel="+ Add" suggestions={coachingLanguageSuggestions} />
          </div>
          <div>
            <p className={label}>Specialties & topics</p>
            <ChipEditor values={draft.specialties} onChange={(specialties) => patch({ specialties })} addLabel="+ Add" />
          </div>
        </div>
        <div className="mt-4">
          <p className={label}>Your experience & achievements <span className="font-medium text-[#7d8896]">(shown as highlights on your listing)</span></p>
          <ChipEditor values={draft.highlights} onChange={(highlights) => patch({ highlights })} addLabel="+ Add highlight" tone="plain" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className={label}>Classes & specs you coach <span className="font-medium text-[#7d8896]">(optional)</span>
            <input value={draft.classesSpecs} onChange={(event) => patch({ classesSpecs: event.target.value })} className={`${field} font-medium`} />
          </label>
          <label className={label}>Where you coach <span className="font-medium text-[#7d8896]">(region, realm, faction, platform)</span>
            <input value={draft.whereCoach} onChange={(event) => patch({ whereCoach: event.target.value })} className={`${field} font-medium`} />
          </label>
        </div>
        <p className="mt-2 text-xs leading-[18px] text-[#a3aebb]">Write where you coach the way buyers of your game will understand.</p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
        <h2 className="text-[15px] font-bold text-white">5. Your coaching options & packages</h2>
        <p className="mt-1.5 text-[13px] leading-[19px] text-[#aab4bf]">Create as many options as you like. Name each one, choose how it&apos;s priced, set any session length and list what&apos;s included. Buyers pick one when they book.</p>
        {draft.options.map((option, index) => (
          <div key={option.id} className="mt-3 rounded-[14px] border border-white/10 bg-[#0e1018] p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-[26px] place-items-center rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[13px] font-extrabold">{index + 1}</span>
              <span className="text-sm font-bold text-white">{option.priceType === "fixed_package" ? `Option ${index + 1} · Package` : `Option ${index + 1}`}</span>
              <div className="ml-auto flex flex-wrap gap-1.5">
                <button type="button" onClick={() => patch({ options: [...draft.options.slice(0, index + 1), { ...option, id: newOptionId(), included: [...option.included] }, ...draft.options.slice(index + 1)] })} className="rounded-lg border border-white/12 px-2 py-1 text-xs font-semibold text-[#c5ced6]">Duplicate</button>
                {index > 0 ? <button type="button" onClick={() => moveOption(index, -1)} className="rounded-lg border border-white/12 px-2 py-1 text-xs font-semibold text-[#c5ced6]">Move up</button> : null}
                {index < draft.options.length - 1 ? <button type="button" onClick={() => moveOption(index, 1)} className="rounded-lg border border-white/12 px-2 py-1 text-xs font-semibold text-[#c5ced6]">Move down</button> : null}
                {draft.options.length > 1 ? <button type="button" onClick={() => patch({ options: draft.options.filter((item) => item.id !== option.id) })} className="rounded-lg border border-white/12 px-2 py-1 text-xs font-semibold text-[#f0a8b0]">Remove</button> : null}
              </div>
            </div>
            <label className={`mt-3 block ${label}`}>Option name
              <input value={option.name} onChange={(event) => updateOption(option.id, { name: event.target.value })} className={`${field} font-medium`} />
            </label>
            <label className={`mt-3 block ${label}`}>Short description
              <input value={option.description} onChange={(event) => updateOption(option.id, { description: event.target.value })} className={`${field} font-medium`} />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className={label}>Price type
                <select value={option.priceType} onChange={(event) => updateOption(option.id, { priceType: event.target.value as CoachingPriceType })} className={field}>
                  <option value="per_session">Per session</option>
                  <option value="per_hour">Per hour</option>
                  <option value="per_review">Per review</option>
                  <option value="fixed_package">Fixed package price</option>
                  <option value="custom_quote">Custom quote</option>
                </select>
              </label>
              <label className={label}>{option.priceType === "fixed_package" ? "Package price" : "Price"}
                <span className="relative mt-2 block">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#a3aebb]">$</span>
                  <input value={option.priceUsd ? String(option.priceUsd) : ""} onChange={(event) => updateOption(option.id, { priceUsd: Number(event.target.value) || 0 })} inputMode="decimal" disabled={option.priceType === "custom_quote"} className="h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] pl-7 pr-3 text-sm text-white disabled:opacity-50" />
                </span>
              </label>
              {option.priceType === "fixed_package" ? (
                <label className={label}>Sessions in package
                  <span className="mt-2 flex gap-2">
                    <input value={option.packageSessions ?? ""} onChange={(event) => updateOption(option.id, { packageSessions: Number(event.target.value) || undefined })} className="h-11 w-[70px] rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" />
                    <span className="flex h-11 flex-1 items-center rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white">× {option.durationAmount || 60} min</span>
                  </span>
                </label>
              ) : (
                <label className={label}>{option.priceType === "per_review" ? "Turnaround" : "Session length"}
                  <span className="mt-2 flex gap-2">
                    <input value={option.durationAmount ?? ""} onChange={(event) => updateOption(option.id, { durationAmount: Number(event.target.value) || undefined })} className="h-11 w-20 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" />
                    <select value={option.durationUnit || "minutes"} onChange={(event) => updateOption(option.id, { durationUnit: event.target.value === "hours" ? "hours" : "minutes" })} className="h-11 flex-1 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white">
                      <option value="minutes">minutes</option>
                      <option value="hours">hours</option>
                    </select>
                  </span>
                </label>
              )}
            </div>
            <div className="mt-3">
              <p className={label}>What&apos;s included <span className="font-medium text-[#7d8896]">(add your own lines)</span></p>
              <div className="mt-2 flex flex-col gap-1.5">
                {option.included.map((line, lineIndex) => (
                  <div key={`${option.id}-${lineIndex}`} className="flex min-h-[38px] items-center gap-2.5 rounded-[10px] border border-white/8 bg-[#0b0d14] px-3 text-[13.5px] text-[#e6e9ee]">
                    <span className="font-extrabold text-[#a78bfa]">✓</span>
                    <input value={line} onChange={(event) => updateOption(option.id, { included: option.included.map((item, itemIndex) => (itemIndex === lineIndex ? event.target.value : item)) })} className="h-9 flex-1 bg-transparent text-sm text-white outline-none" />
                    <button type="button" onClick={() => updateOption(option.id, { included: option.included.filter((_, itemIndex) => itemIndex !== lineIndex) })} className="text-[#8b98a5]">×</button>
                  </div>
                ))}
                <button type="button" onClick={() => updateOption(option.id, { included: [...option.included, ""] })} className="flex min-h-[38px] items-center rounded-[10px] border border-dashed border-white/8 px-3 text-[13.5px] font-semibold text-[#c4b5fd]">+ Add what&apos;s included</button>
              </div>
            </div>
          </div>
        ))}
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          <button type="button" onClick={() => patch({ options: [...draft.options, blankOption("option", newOptionId())] })} className="flex min-h-16 flex-col justify-center rounded-xl border border-dashed border-[#c4b5fd]/40 bg-[rgba(139,92,246,0.05)] px-3 py-2.5 text-left">
            <b className="text-[13.5px] text-[#c4b5fd]">+ Add coaching option</b>
            <span className="text-xs text-[#a3aebb]">Start blank and name it yourself</span>
          </button>
          <button type="button" onClick={() => patch({ options: [...draft.options, blankOption("package", newOptionId())] })} className="flex min-h-16 flex-col justify-center rounded-xl border border-dashed border-[#c4b5fd]/40 bg-[rgba(139,92,246,0.05)] px-3 py-2.5 text-left">
            <b className="text-[13.5px] text-[#c4b5fd]">+ Add package or bundle</b>
            <span className="text-xs text-[#a3aebb]">Several sessions for one price</span>
          </button>
          <button type="button" onClick={() => patch({ options: [...draft.options, blankOption("custom", newOptionId())], allowCustomRequest: true })} className="flex min-h-16 flex-col justify-center rounded-xl border border-dashed border-[#c4b5fd]/40 bg-[rgba(139,92,246,0.05)] px-3 py-2.5 text-left">
            <b className="text-[13.5px] text-[#c4b5fd]">+ Add custom request option</b>
            <span className="text-xs text-[#a3aebb]">Buyer messages you, you quote a price</span>
          </button>
        </div>
        <p className="mt-2 text-xs leading-[18px] text-[#a3aebb]">Price types: <b className="font-semibold text-[#c4b5fd]">per session</b>, <b className="font-semibold text-[#c4b5fd]">per hour</b>, <b className="font-semibold text-[#c4b5fd]">per review</b>, <b className="font-semibold text-[#c4b5fd]">fixed package price</b>, or <b className="font-semibold text-[#c4b5fd]">custom quote</b>. Session length can be any number of minutes or hours.</p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
        <h2 className="text-[15px] font-bold text-white">6. Availability & booking</h2>
        <p className="mt-1.5 text-[13px] leading-[19px] text-[#aab4bf]">Say when you&apos;re free in your own words.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <p className={label}>Days you&apos;re usually available</p>
            <div className="mt-2 flex gap-1.5">
              {coachingDays.map((day) => {
                const on = draft.days.includes(day);
                return (
                  <button key={day} type="button" onClick={() => patch({ days: on ? draft.days.filter((item) => item !== day) : [...draft.days, day] })} className={`h-[38px] flex-1 rounded-[10px] border text-[13px] font-semibold ${on ? "border-[#c4b5fd] bg-[rgba(139,92,246,0.28)] text-white" : "border-white/10 text-[#a3aebb]"}`}>{day}</button>
                );
              })}
            </div>
          </div>
          <label className={label}>Usual hours <span className="font-medium text-[#7d8896]">(your time zone)</span>
            <input value={draft.usualHours} onChange={(event) => patch({ usualHours: event.target.value })} className={`${field} font-medium`} />
          </label>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <p className={label}>How soon you can start a session</p>
            <div className="mt-2 flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm font-semibold text-white">
              <span className="text-[#a3aebb]">Within</span>
              <input value={draft.startWithinAmount} onChange={(event) => patch({ startWithinAmount: event.target.value })} className="h-[30px] w-14 rounded-lg border border-white/14 bg-white/[0.04] text-center text-sm text-white" />
              <select value={draft.startWithinUnit} onChange={(event) => patch({ startWithinUnit: event.target.value as CoachingDraft["startWithinUnit"] })} className="h-[30px] flex-1 rounded-lg border border-white/14 bg-white/[0.04] px-2 text-sm text-white">
                <option value="minutes">minutes</option>
                <option value="hours">hours</option>
                <option value="days">days</option>
              </select>
            </div>
          </div>
          <label className={label}>Extra availability notes <span className="font-medium text-[#7d8896]">(optional)</span>
            <input value={draft.availabilityNotes} onChange={(event) => patch({ availabilityNotes: event.target.value })} className={`${field} font-medium`} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-7">
          <Switch on={draft.buyersCanSuggestTime} onToggle={() => patch({ buyersCanSuggestTime: !draft.buyersCanSuggestTime })} label="Buyers can suggest a session time when booking" />
          <Switch on={draft.allowCustomRequest} onToggle={() => patch({ allowCustomRequest: !draft.allowCustomRequest })} label="Allow buyers to message me for a custom request" />
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
        <h2 className="text-[15px] font-bold text-white">7. Questions for the buyer <span className="text-xs font-medium text-[#a3aebb]">(optional)</span></h2>
        <p className="mt-1.5 text-[13px] leading-[19px] text-[#aab4bf]">Ask what you need to prepare. Buyers answer these when they book.</p>
        {draft.questions.map((question, index) => (
          <div key={question.id} className="mt-2 flex items-center gap-2.5">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/[0.07] text-xs font-bold text-[#c5ced6]">{index + 1}</span>
            <input value={question.text} onChange={(event) => patch({ questions: draft.questions.map((item) => (item.id === question.id ? { ...item, text: event.target.value } : item)) })} className="h-11 flex-1 rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm text-white" />
            <Switch on={question.required} onToggle={() => patch({ questions: draft.questions.map((item) => (item.id === question.id ? { ...item, required: !item.required } : item)) })} label={question.required ? "Required" : "Optional"} />
            <button type="button" onClick={() => patch({ questions: draft.questions.filter((item) => item.id !== question.id) })} className="text-base text-[#8b98a5]">×</button>
          </div>
        ))}
        <button type="button" onClick={() => patch({ questions: [...draft.questions, { id: `q-${draft.questions.length + 1}-${newOptionId()}`, text: "", required: true }] })} className="mt-2 rounded-full border border-dashed border-white/25 px-3 py-1.5 text-[13px] font-semibold text-[#c4b5fd]">+ Add a question</button>
      </section>
    </>
  );
}

export function CoachingBuyerPreview({ draft }: { draft: CoachingDraft }) {
  const photos = draft.media.filter((item) => item.kind === "photo").length;
  const videos = draft.media.filter((item) => item.kind === "video").length;
  const cover = draft.media.find((item) => item.kind === "photo") ?? draft.media[0];
  const priced = draft.options.filter((option) => option.priceType !== "custom_quote" && option.priceUsd > 0);
  const from = fromPriceUsd(draft.options, priced[0]?.priceUsd ?? 0);
  return (
    <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
      <h2 className="text-sm font-bold text-white">Buyer preview</h2>
      <p className="mt-2 text-xs text-[#a3aebb]">How your listing card and options will look.</p>
      <div className="relative mt-3 aspect-video overflow-hidden rounded-xl bg-[#0b0d14]">
        {cover ? (cover.kind === "video" ? <video src={cover.url} className="h-full w-full object-cover" muted /> : <img src={cover.url} alt="" className="h-full w-full object-cover" />) : null}
        {draft.media.length > 0 ? <span className="absolute bottom-2 right-2 rounded-md bg-[rgba(11,13,20,0.75)] px-1.5 py-0.5 text-[11px] font-bold text-white">{photos} photo{photos === 1 ? "" : "s"}{videos ? ` · ${videos} video` : ""}</span> : null}
      </div>
      <p className="mt-2.5 text-sm font-bold leading-5 text-white">{draft.title || "Your coaching title"}</p>
      <p className="mt-1.5 text-[13px] text-[#c5ced6]">From <b className="text-lg font-extrabold text-[#c4b5fd]">${from.toFixed(2)}</b></p>
      <div className="mt-2 flex flex-wrap gap-2">
        {draft.languages.map((item) => <span key={item} className="rounded-full border border-white/12 bg-white/[0.05] px-2 py-1 text-xs text-[#e6e9ee]">{item}</span>)}
        <span className="rounded-full border border-white/12 bg-white/[0.05] px-2 py-1 text-xs text-[#e6e9ee]">{draft.options.length} option{draft.options.length === 1 ? "" : "s"}</span>
      </div>
      <div className="mt-2.5 flex flex-col gap-1.5">
        {draft.options.filter((option) => option.name).map((option) => (
          <div key={option.id} className="flex justify-between gap-2 rounded-lg bg-[#0b0d14] px-2.5 py-1.5 text-[12.5px] text-[#c5ced6]">
            <span>{optionBookingLabel(option)}</span>
            <b className="whitespace-nowrap font-bold text-white">{option.priceType === "custom_quote" ? "Quote" : `$${option.priceUsd.toFixed(2)}`}</b>
          </div>
        ))}
      </div>
      <p className="sr-only">{priceTypeLabel("per_session")}</p>
    </div>
  );
}
