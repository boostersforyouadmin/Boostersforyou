"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Price } from "@/components/price";

export type ServiceCardData = {
  slug: string;
  name: string;
  badge?: string | null;
  liveSchedule?: boolean;
  todo?: boolean;
  image: string;
  bullets: string[];
  priceFromUsd?: number | null;
  fixedPrice?: boolean;
};

export function PagedServices({ gameSlug, services }: { gameSlug: string; services: ServiceCardData[] }) {
  const [count, setCount] = useState(12);
  const shown = services.slice(0, count);

  return (
    <>
      <ul className="mt-3 grid gap-3">
        {shown.map((service) => (
          <li key={service.slug}>
            <Link href={`/games/${gameSlug}/${service.slug}`} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <span className="relative block min-h-28 overflow-hidden rounded-xl">
                <Image src={service.image} alt="" fill sizes="144px" loading="lazy" className="object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-[#0b0d14]/70 via-transparent to-[#0b0d14]/25" />
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  {service.badge ? <span className="rounded-full border border-[#c4b5fd]/50 px-2 py-0.5 text-xs font-semibold text-[#c4b5fd]">{service.badge}</span> : null}
                  {service.liveSchedule ? <span className="text-xs font-semibold text-[#c4b5fd]">Live schedule</span> : null}
                  {service.todo ? <span className="text-xs font-bold text-amber-300">TODO</span> : null}
                </span>
                <span className="mt-1 block font-bold text-white">{service.name}</span>
                <ul className="mt-2 space-y-1 text-sm text-[#c5ced6]">
                  {service.bullets.slice(0, 3).map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
                <span className="mt-2 block text-sm font-bold text-white">
                  {service.priceFromUsd == null ? "Quote" : service.fixedPrice ? <Price usd={service.priceFromUsd} /> : <>From <Price usd={service.priceFromUsd} /></>}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {count < services.length ? (
        <button type="button" onClick={() => setCount((value) => value + 24)} className="mt-3 h-10 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white">
          Show more ({services.length - count} left)
        </button>
      ) : null}
    </>
  );
}
