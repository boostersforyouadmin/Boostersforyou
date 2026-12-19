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
  compact = false,
}: {
  slug: string;
  name: string;
  href?: string;
  primary?: ReactNode;
  secondary?: ReactNode;
  compact?: boolean;
}) {
  const art = realArt(slug);
  const hero = art.hero?.path ?? `/art/${slug}.jpg`;
  const logo = art.logo?.path;

  return (
    <Link
      href={href}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#171a21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22d3ee]"
    >
      <span className="relative block aspect-[23/10] overflow-hidden">
        <span className="game-card-art absolute inset-0">
          <Image src={hero} alt="" fill sizes="(max-width: 768px) 46vw, 22vw" className="object-cover" />
        </span>
        <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(15,17,21,0.42)_0%,rgba(15,17,21,0.78)_100%)]" />
        {logo ? (
          <span className="pointer-events-none absolute inset-0 grid place-items-center px-[8%]">
            <span className="relative h-[70%] w-[84%]">
              <Image
                src={logo}
                alt=""
                fill
                sizes="(max-width: 768px) 40vw, 240px"
                className="object-contain object-center [filter:drop-shadow(0_0_1px_rgba(244,247,248,0.9))_drop-shadow(0_2px_8px_rgba(0,0,0,0.92))]"
              />
            </span>
          </span>
        ) : null}
      </span>
      <span className={`relative block min-w-0 ${compact ? "px-2 py-2" : "px-3 py-3"}`}>
        <span className={`line-clamp-2 font-extrabold text-[#f4f7f8] ${compact ? "pr-4 text-xs leading-snug sm:text-sm" : "text-sm leading-snug"}`}>{name}</span>
        {compact ? (
          <span className="mt-1 block truncate text-[11px] text-[#94a3b8]">{primary}</span>
        ) : (
          <>
            <span className="mt-1 block min-h-5 truncate text-sm text-[#c5ced6]">{primary}</span>
            <span className="block min-h-5 truncate text-sm text-[#c5ced6]">{secondary}</span>
          </>
        )}
        {compact ? (
          <span className="pointer-events-none absolute top-2 right-2 text-[#22d3ee] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true">
            →
          </span>
        ) : null}
      </span>
    </Link>
  );
}
