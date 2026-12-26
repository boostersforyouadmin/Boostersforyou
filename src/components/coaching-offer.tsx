"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { CoachingRichText } from "@/components/coaching-rich-text";
import { Price } from "@/components/price";
import { useAuth } from "@/lib/auth";
import type { MarketOffer } from "@/lib/buyer-market";
import {
  availabilitySummary,
  bookableOptions,
  optionBookingLabel,
  optionDurationLabel,
  optionSubtotal,
  priceTypeLabel,
  quantityLabel,
  startWithinSummary,
  youtubeEmbed,
  type CoachingOption,
} from "@/lib/coaching-listing";
import { handlingFeeUsd } from "@/lib/marketplace-config";
import { sellerMessageHref } from "@/lib/message-link";

export function CoachingOffer({ offer, preview = false }: { offer: MarketOffer; preview?: boolean }) {
  const view = offer.coaching;
  const router = useRouter();
  const { user } = useAuth();
  const options = view?.options ?? [];
  const bookable = bookableOptions(options);
  const [optionId, setOptionId] = useState(bookable[0]?.id ?? options[0]?.id ?? "");
  const selected = options.find((option) => option.id === optionId) ?? bookable[0] ?? options[0];
  const [qty, setQty] = useState(1);
  const [preferredTime, setPreferredTime] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [mediaIndex, setMediaIndex] = useState(0);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const media = view?.media ?? [];
  const current = media[mediaIndex] ?? media[0];
  const quantity = selected?.priceType === "fixed_package" ? 1 : qty;
  const subtotal = selected ? optionSubtotal(selected, quantity) : offer.priceUsd ?? 0;
  const handling = handlingFeeUsd(subtotal);
  const total = Math.round((subtotal + handling) * 100) / 100;
  const messageHref = offer.seller ? sellerMessageHref(offer.seller.id, { kind: "coaching", id: offer.id }) : "/messages";
  const embed = view?.videoLink ? youtubeEmbed(view.videoLink) : "";

  const details = useMemo(() => {
    if (!view) return [];
    return [
      view.classesSpecs ? ["Classes & specs", view.classesSpecs] : null,
      view.whereCoach ? ["Where", view.whereCoach] : null,
      availabilitySummary(view) ? ["Available", availabilitySummary(view)] : null,
      startWithinSummary(view.startWithinAmount, view.startWithinUnit) ? ["Can start", startWithinSummary(view.startWithinAmount, view.startWithinUnit)] : null,
      view.buyersCanSuggestTime ? ["Session times", "Suggest a time when booking"] : null,
      view.availabilityNotes ? ["Extra notes", view.availabilityNotes] : null,
    ].filter((row): row is [string, string] => Boolean(row));
  }, [view]);

  async function book() {
    if (preview) return;
    setError("");
    if (!user) {
      router.push(`/sign-in?next=${encodeURIComponent(`/offers/coaching/${offer.id}`)}`);
      return;
    }
    if (!selected || selected.priceType === "custom_quote") {
      setError("Message the coach for a custom quote.");
      return;
    }
    for (const question of view?.questions ?? []) {
      if (question.required && !(answers[question.id] ?? "").trim()) {
        setError(`Answer: ${question.text}`);
        return;
      }
    }
    setSending(true);
    const response = await fetch("/api/coaching", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "book",
        listingId: offer.id,
        optionId: selected.id,
        quantity,
        preferredTime,
        answers,
      }),
    });
    const body = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(body.error ?? "Could not start checkout.");
      return;
    }
    if (body.url) window.location.assign(body.url);
  }

  if (!view) return null;

  return (
    <article className="bg-[#0b0d14] text-white">
      <div className="mx-auto w-full max-w-[1152px] px-4 py-6 pb-16">
        <p className="text-[13px] font-semibold text-[#a3aebb]">
          <Link href="/games" className="text-[#c5ced6]">Games</Link>
          {" / "}
          <Link href={`/games/${offer.gameSlug}`} className="text-[#c5ced6]">{offer.gameName}</Link>
          {" / "}
          <span className="text-[#c5ced6]">Coaching</span>
          {" / "}
          {offer.title}
        </p>
        <div className="mt-3.5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-[#0b0d14]">
              {current?.kind === "video" ? <video src={current.url} controls className="h-full w-full object-cover" /> : current ? <img src={current.url} alt="" className="h-full w-full object-cover" /> : <img src={offer.art} alt="" className="h-full w-full object-cover" />}
              {media.length > 0 ? <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-[rgba(11,13,20,0.78)] px-2 py-1 text-xs font-bold">{mediaIndex + 1} / {media.length}</span> : null}
            </div>
            {media.length > 1 ? (
              <div className="mt-2.5 grid grid-cols-5 gap-2">
                {media.map((item, index) => (
                  <button key={`${item.url}-${index}`} type="button" onClick={() => setMediaIndex(index)} className={`relative aspect-[16/10] overflow-hidden rounded-[10px] ${index === mediaIndex ? "border-2 border-[#c4b5fd]" : "border border-white/10"}`}>
                    {item.kind === "video" ? <video src={item.url} className="h-full w-full object-cover" muted /> : <img src={item.url} alt="" className="h-full w-full object-cover" />}
                    {item.kind === "video" ? <span className="absolute inset-0 grid place-items-center text-white"><span className="grid size-7 place-items-center rounded-full border border-white/40 bg-[rgba(11,13,20,0.72)] text-[11px]">▶</span></span> : null}
                  </button>
                ))}
              </div>
            ) : null}
            {embed ? <iframe title="Coaching video" src={embed} className="mt-3 aspect-video w-full rounded-2xl border border-white/10" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : view.videoLink ? <a href={view.videoLink} className="mt-3 inline-block text-sm font-semibold text-[#c4b5fd]" target="_blank" rel="noreferrer">Watch the coaching clip</a> : null}
          </div>
          <div>
            <span className="inline-flex items-center rounded-full border border-[#c4b5fd]/45 bg-[rgba(139,92,246,0.22)] px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-[#ede9fe]">COACHING · {offer.gameName.toUpperCase()}</span>
            <h1 className="mt-2.5 text-[28px] font-extrabold leading-[1.2]">{offer.title}</h1>
            <p className="mt-2.5 text-sm leading-[21px] text-[#c5ced6]">{view.lead}</p>
            {view.styles.length > 0 ? (
              <div className="mt-3.5">
                <p className="text-xs font-semibold text-[#a3aebb]">Coaching styles</p>
                <div className="mt-2 flex flex-wrap gap-2">{view.styles.map((item) => <span key={item} className="rounded-full border border-[#c4b5fd]/40 bg-[rgba(139,92,246,0.18)] px-3 py-1.5 text-[13px] font-semibold">{item}</span>)}</div>
              </div>
            ) : null}
            {(view.languages.length > 0 || view.specialties.length > 0) ? (
              <div className="mt-3.5 grid gap-4 sm:grid-cols-[1fr_1.4fr]">
                {view.languages.length > 0 ? <div><p className="text-xs font-semibold text-[#a3aebb]">Languages</p><div className="mt-2 flex flex-wrap gap-2">{view.languages.map((item) => <span key={item} className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[13px] font-semibold text-[#e6e9ee]">{item}</span>)}</div></div> : null}
                {view.specialties.length > 0 ? <div><p className="text-xs font-semibold text-[#a3aebb]">Specialties</p><div className="mt-2 flex flex-wrap gap-2">{view.specialties.map((item) => <span key={item} className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[13px] font-semibold text-[#e6e9ee]">{item}</span>)}</div></div> : null}
              </div>
            ) : null}
            {view.highlights.length > 0 ? (
              <div className="mt-3.5">
                <p className="text-xs font-semibold text-[#a3aebb]">Coach highlights</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {view.highlights.map((item) => <div key={item} className="flex items-center gap-2 rounded-[10px] border border-white/8 bg-white/[0.035] px-2.5 py-2 text-[13px] font-semibold text-[#e6e9ee]"><span className="text-[#a78bfa]">★</span>{item}</div>)}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-4">
            <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
              <h2 className="text-[15px] font-bold">Choose your coaching option <span className="text-xs font-medium text-[#a3aebb]">· {options.length} option{options.length === 1 ? "" : "s"} from this coach</span></h2>
              {options.filter((option) => option.priceType !== "custom_quote").map((option) => (
                <OptionCard key={option.id} option={option} selected={selected?.id === option.id} onSelect={() => { setOptionId(option.id); setQty(1); }} />
              ))}
              {view.allowCustomRequest ? (
                <div className="mt-2.5 grid grid-cols-[22px_minmax(0,1fr)_auto] gap-3 rounded-[14px] border border-dashed border-[#c4b5fd]/40 bg-[#0e1018] p-3.5">
                  <span className="mt-0.5 text-lg font-extrabold text-[#c4b5fd]">+</span>
                  <div>
                    <div className="text-[15px] font-bold">Something else? Ask for a custom request</div>
                    <div className="mt-1 text-[13px] leading-[19px] text-[#c5ced6]">Message the coach with what you want to work on and agree a plan and price in chat.</div>
                  </div>
                  <Link href={preview ? "#" : messageHref} className="inline-flex h-[38px] items-center rounded-xl border border-white/15 px-4 text-sm font-bold">Message coach</Link>
                </div>
              ) : null}
            </section>

            <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
              <h2 className="text-[15px] font-bold">About this coaching</h2>
              <CoachingRichText html={view.description || offer.detail} className="mt-2.5 text-sm leading-[22px] text-[#d5dbe2] [&_a]:text-[#c4b5fd] [&_h3]:mb-1.5 [&_h3]:text-sm [&_h3]:font-bold [&_li]:my-0.5 [&_ol]:mb-2.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2.5 [&_ul]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5" />
            </section>

            {details.length > 0 ? (
              <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
                <h2 className="text-[15px] font-bold">Details</h2>
                <div className="mt-2.5 grid gap-x-5 sm:grid-cols-2">
                  {details.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-3 border-b border-white/[0.06] py-2 text-[13.5px]">
                      <span className="text-[#a3aebb]">{label}</span>
                      <b className="text-right font-bold">{value}</b>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {view.questions.length > 0 ? (
              <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px]">
                <h2 className="text-[15px] font-bold">Questions the coach will ask when you book</h2>
                <ul className="mt-2.5 flex flex-col gap-1.5">
                  {view.questions.map((question, index) => (
                    <li key={question.id} className="flex items-center gap-2.5 text-[13.5px] text-[#e6e9ee]">
                      <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-white/[0.07] text-[11px] font-bold text-[#c5ced6]">{index + 1}</span>
                      {question.text}
                      <em className="ml-auto text-[11.5px] not-italic text-[#a3aebb]">{question.required ? "Required" : "Optional"}</em>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-[18px] lg:sticky lg:top-24">
            <p className="text-xs font-semibold text-[#a3aebb]">Selected option</p>
            <p className="mt-1 text-[15px] font-bold">{selected ? optionBookingLabel(selected) : "Choose an option"}</p>
            <p className="mt-2.5 text-[30px] font-extrabold">
              {selected?.priceType === "custom_quote" ? "Custom quote" : <Price usd={selected?.priceUsd ?? 0} />}
              {selected && selected.priceType !== "custom_quote" ? <small className="ml-1 text-[13px] font-semibold text-[#a3aebb]">{priceTypeLabel(selected.priceType)}</small> : null}
            </p>
            {selected && selected.priceType !== "fixed_package" && selected.priceType !== "custom_quote" ? (
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[13px] text-[#c5ced6]">{quantityLabel(selected.priceType)}</span>
                <div className="flex overflow-hidden rounded-[10px] border border-white/12">
                  <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} className="grid size-9 place-items-center font-bold">−</button>
                  <span className="grid h-9 w-11 place-items-center border-x border-white/10 font-bold">{qty}</span>
                  <button type="button" onClick={() => setQty((value) => Math.min(20, value + 1))} className="grid size-9 place-items-center font-bold">+</button>
                </div>
              </div>
            ) : null}
            {view.buyersCanSuggestTime ? (
              <label className="mt-3 block text-xs font-semibold text-[#a3aebb]">Preferred session time <span className="font-medium text-[#7d8896]">(optional)</span>
                <input value={preferredTime} onChange={(event) => setPreferredTime(event.target.value)} placeholder="Suggest a day and time" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm font-medium text-white" />
              </label>
            ) : null}
            {view.questions.length > 0 ? (
              <div className="mt-3 space-y-2">
                {view.questions.map((question) => (
                  <label key={question.id} className="block text-xs font-semibold text-[#a3aebb]">{question.text}{question.required ? "" : " (optional)"}
                    <input value={answers[question.id] ?? ""} onChange={(event) => setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 text-sm font-medium text-white" />
                  </label>
                ))}
              </div>
            ) : null}
            {selected && selected.priceType !== "custom_quote" ? (
              <div className="mt-3 border-t border-white/8 pt-2.5 text-[13px] text-[#c5ced6]">
                <div className="mt-1.5 flex justify-between"><span>{selected.name} × {quantity}</span><span><Price usd={subtotal} /></span></div>
                <div className="mt-1.5 flex justify-between"><span>Buyer handling fee (2%, min $0.50)</span><span><Price usd={handling} /></span></div>
                <div className="mt-1.5 flex justify-between font-bold text-white"><span>Total</span><span><Price usd={total} /></span></div>
              </div>
            ) : null}
            <button type="button" disabled={sending || preview} onClick={() => void book()} className="mt-3.5 flex h-12 w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[15px] font-extrabold text-white disabled:opacity-60">{sending ? "Booking…" : "Book session"}</button>
            <Link href={preview ? "#" : messageHref} className="mt-2 flex h-11 w-full items-center justify-center rounded-xl border border-white/15 text-sm font-bold">Message coach</Link>
            <p className="mt-3 rounded-xl bg-[#0b0d14] px-3 py-2.5 text-[12.5px] leading-[19px] text-[#c5ced6]"><b className="text-white">Buyer Protection:</b> Boostersforyou holds payment until you confirm the session is complete.</p>
            {error ? <p className="mt-2 text-sm text-amber-300">{error}</p> : null}
          </aside>
        </div>
      </div>
    </article>
  );
}

function OptionCard({ option, selected, onSelect }: { option: CoachingOption; selected: boolean; onSelect: () => void }) {
  const duration = optionDurationLabel(option);
  return (
    <button type="button" onClick={onSelect} className={`mt-2.5 grid w-full grid-cols-[22px_minmax(0,1fr)_auto] gap-3 rounded-[14px] border p-3.5 text-left ${selected ? "border-[#c4b5fd] bg-[rgba(139,92,246,0.10)] shadow-[0_0_0_3px_rgba(139,92,246,0.18)]" : "border-white/10 bg-[#0e1018]"}`}>
      <span className={`mt-0.5 size-5 rounded-full border-2 ${selected ? "border-[#a78bfa] bg-[radial-gradient(circle,#a78bfa_0_5px,transparent_6px)]" : "border-[#6b7684]"}`} />
      <span>
        <span className="block text-[15px] font-bold">{option.name}</span>
        {option.description ? <span className="mt-1 block text-[13px] leading-[19px] text-[#c5ced6]">{option.description}</span> : null}
        <span className="mt-2 flex flex-wrap gap-1.5">
          {duration ? <span className="rounded-full border border-[#c4b5fd]/30 bg-[rgba(139,92,246,0.18)] px-2 py-0.5 text-xs font-semibold text-[#ddd6fe]">{duration}</span> : null}
          {option.priceType === "fixed_package" ? <span className="rounded-full border border-[#c4b5fd]/30 bg-[rgba(139,92,246,0.18)] px-2 py-0.5 text-xs font-semibold text-[#ddd6fe]">Package</span> : null}
        </span>
        {option.included.filter(Boolean).length > 0 ? (
          <span className="mt-2 grid gap-1 sm:grid-cols-2">
            {option.included.filter(Boolean).map((line) => <span key={line} className="flex gap-1.5 text-[13px] text-[#e6e9ee]"><b className="text-[#a78bfa]">✓</b>{line}</span>)}
          </span>
        ) : null}
      </span>
      <span className="whitespace-nowrap text-right">
        <b className="block text-xl font-extrabold">{option.priceType === "custom_quote" ? "Quote" : `$${option.priceUsd.toFixed(2)}`}</b>
        <span className="text-xs text-[#a3aebb]">{priceTypeLabel(option.priceType)}</span>
      </span>
    </button>
  );
}
