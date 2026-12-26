"use client";

import { useEffect, useRef } from "react";

import { COACHING_DESCRIPTION_MAX, plainTextFromHtml, sanitizeCoachingHtml } from "@/lib/coaching-listing";

export function CoachingRichText({ html, className }: { html: string; className?: string }) {
  const safe = sanitizeCoachingHtml(html);
  if (!safe) return null;
  return <div className={className} dangerouslySetInnerHTML={{ __html: safe }} />;
}

export function CoachingDescriptionEditor({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const count = plainTextFromHtml(value).length;

  useEffect(() => {
    if (!ref.current) return;
    if (ref.current.innerHTML !== value) ref.current.innerHTML = value || "";
  }, [value]);

  function command(name: string, arg?: string) {
    ref.current?.focus();
    document.execCommand(name, false, arg);
    sync();
  }

  function sync() {
    const html = sanitizeCoachingHtml(ref.current?.innerHTML ?? "");
    const text = plainTextFromHtml(html);
    if (text.length > COACHING_DESCRIPTION_MAX) return;
    onChange(html);
  }

  return (
    <div>
      <div className="mt-2 flex flex-wrap gap-1">
        <button type="button" onClick={() => command("bold")} className="inline-flex h-7 min-w-[30px] items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-2 text-xs font-bold text-[#c5ced6]">B</button>
        <button type="button" onClick={() => command("italic")} className="inline-flex h-7 min-w-[30px] items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-2 text-xs font-bold italic text-[#c5ced6]">I</button>
        <button type="button" onClick={() => command("insertUnorderedList")} className="inline-flex h-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-2 text-xs font-bold text-[#c5ced6]">• List</button>
        <button type="button" onClick={() => command("insertOrderedList")} className="inline-flex h-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-2 text-xs font-bold text-[#c5ced6]">1. List</button>
        <button
          type="button"
          onClick={() => {
            const href = window.prompt("Paste a link");
            if (href) command("createLink", href);
          }}
          className="inline-flex h-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-2 text-xs font-bold text-[#c5ced6]"
        >
          Link
        </button>
      </div>
      <div
        ref={ref}
        contentEditable
        role="textbox"
        aria-multiline="true"
        onInput={sync}
        onBlur={sync}
        className="mt-2 min-h-[140px] w-full rounded-xl border border-white/10 bg-[#0b0d14] px-3 py-3 text-sm leading-[21px] text-[#e6e9ee] outline-none [&_a]:text-[#c4b5fd] [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
      />
      <p className="mt-1 text-right text-xs font-medium text-[#7d8896]">{count} / 3,000</p>
    </div>
  );
}
