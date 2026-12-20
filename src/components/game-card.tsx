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
  offerCount = 0,
}: {
  slug: string;
  name: string;
  href?: string;
  primary?: ReactNode;
  secondary?: ReactNode;
  compact?: boolean;
  offerCount?: number;
}) {
  const art = realArt(slug);
  const hero = art.hero?.path ?? `/art/${slug}.jpg`;
  const logo = art.logo?.path;
  const wow = slug === "world-of-warcraft";

  return (
    <Link
      href={href}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#171a21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22d3ee]"
    >
      <span className="relative block aspect-[23/10] overflow-hidden">
        <span className="game-card-art absolute inset-0">
          <Image src={hero} alt="" fill sizes="(max-width: 768px) 46vw, 22vw" className="object-cover" />
        </span>
        <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(15,17,21,0.28)_0%,rgba(15,17,21,0.72)_100%)]" />
        {logo ? (
          <span className="pointer-events-none absolute inset-0 grid place-items-center px-[8%]">
            <span className="relative h-[70%] w-[84%]">
              <Image
                src={logo}
                alt=""
                fill
                sizes="(max-width: 768px) 40vw, 240px"
                className={`object-contain object-center ${wow ? "" : "drop-shadow-[0_2px_8px_rgba(0,0,0,0.92)]"}`}
              />
            </span>
          </span>
        ) : null}
        {offerCount > 0 ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-[#22d3ee] px-2 py-0.5 text-[10px] font-bold text-[#041316]">
            {offerCount} live {offerCount === 1 ? "offer" : "offers"}
          </span>
        ) : null}
      </span>
      <span className={`relative block min-w-0 ${compact ? "px-2.5 py-2.5" : "px-3 py-3"}`}>
        <span className={`line-clamp-2 font-extrabold text-[#f4f7f8] ${compact ? "text-xs leading-snug sm:text-sm" : "text-sm leading-snug"}`}>{name}</span>
        {compact ? (
          <span className="mt-1 block text-[11px] leading-4 text-[#94a3b8]">{primary}</span>
        ) : (
          <>
            <span className="mt-1 block min-h-5 text-sm text-[#c5ced6]">{primary}</span>
            <span className="block min-h-5 text-sm text-[#c5ced6]">{secondary}</span>
          </>
        )}
      </span>
    </Link>
  );
}
