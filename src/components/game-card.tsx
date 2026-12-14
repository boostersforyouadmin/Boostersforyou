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
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/40" />
        {logo ? (
          <span className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="relative h-[68%] w-[78%]">
              <Image
                src={logo}
                alt=""
                fill
                sizes="(max-width: 768px) 40vw, 280px"
                className="object-contain object-center drop-shadow-[0_3px_10px_rgba(0,0,0,0.92)]"
              />
            </span>
          </span>
        ) : art.logoInArt ? null : (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center px-[8%]">
            <span className="text-center text-[clamp(0.95rem,2.5vw,1.7rem)] leading-[0.92] font-black tracking-[0.12em] text-white uppercase drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
              {name}
            </span>
          </span>
        )}
      </span>
      <span className="block min-w-0 px-3 py-3">
        <span className="block truncate font-bold text-white">{name}</span>
        <span className="mt-1 block min-h-5 truncate text-sm text-[#c5ced6]">{primary}</span>
        <span className="block min-h-5 truncate text-sm text-[#c5ced6]">{secondary}</span>
      </span>
    </Link>
  );
}
