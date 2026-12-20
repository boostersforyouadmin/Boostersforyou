"use client";

import Link from "next/link";
import { useState } from "react";

import { ArtSlot } from "@/components/art-slot";
import type { CatalogueGame } from "@/lib/catalog";
import { Price } from "@/components/price";

export function GameBoard({ game }: { game: CatalogueGame }) {
  const categories = ["All", ...Array.from(new Set(game.services.map((service) => service.category)))];
  const [category, setCategory] = useState("All");
  const services = game.services.filter((service) => category === "All" || service.category === category);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${item === category ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border border-white/15 text-white/85"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {services.map((service) => (
          <li key={service.slug}>
            <Link
              href={`/games/${game.slug}/${service.slug}`}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-3"
            >
              <span className="relative block size-16 shrink-0 overflow-hidden rounded-lg">
                <ArtSlot
                  src={`/art/${game.slug}/${service.slug}.webp`}
                  seed={game.slug}
                  variant={service.slug}
                  alt=""
                  sizes="64px"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-white">{service.name}</span>
                <span className="mt-0.5 block text-sm text-[#c5ced6]"><Price aud={service.exampleFromAud} /></span>
              </span>
              <span className="shrink-0 rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 py-2 text-sm font-bold text-[#ffffff]">Buy</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
