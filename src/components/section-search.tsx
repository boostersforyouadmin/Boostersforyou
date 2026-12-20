"use client";

import { Search } from "lucide-react";

export function SectionSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="relative mt-4 block w-full">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#c4b5fd]" aria-hidden="true" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search games or services"
        aria-label="Search games or services"
        className="h-[52px] w-full rounded-2xl border border-[#c4b5fd]/50 bg-[rgba(255,255,255,0.045)] pr-4 pl-12 text-base text-white placeholder:text-[#8b98a5] focus:border-[#c4b5fd] focus:outline-none"
      />
    </label>
  );
}
