import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { realArt } from "@/lib/real-art";

export function GameCard({
  slug,
  name,
  href = `/games/${slug}`,
  primary,
  secondary,
}: {
  slug: string;
  name: string;
  href?: string;
  primary?: ReactNode;
  secondary?: ReactNode;
}) {
  const art = realArt(slug);
  const hero = art.hero?.path ?? `/art/${slug}.jpg`;

  return (
    <Link
      href={href}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#171a21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22d3ee]"
    >
      <span className="relative block aspect-[23/10] overflow-hidden">
        <span className="game-card-art absolute inset-0">
          <Image src={hero} alt="" fill sizes="(max-width: 768px) 46vw, 22vw" className="object-cover" />
        </span>
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,#0f1115_0%,rgba(15,17,21,0.88)_38%,rgba(15,17,21,0.2)_100%)]" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 px-3 pb-2.5">
          <span className="line-clamp-2 text-sm leading-tight font-extrabold text-[#f4f7f8] [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">{name}</span>
        </span>
      </span>
      <span className="block min-w-0 px-3 py-3">
        <span className="block truncate font-bold text-white">{name}</span>
        <span className="mt-1 block min-h-5 truncate text-sm text-[#c5ced6]">{primary}</span>
        <span className="block min-h-5 truncate text-sm text-[#c5ced6]">{secondary}</span>
      </span>
    </Link>
  );
}
