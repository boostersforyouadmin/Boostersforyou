import Image from "next/image";
import Link from "next/link";

import { realArt } from "@/lib/real-art";

export function GameCard({ slug, name }: { slug: string; name: string }) {
  const art = realArt(slug);
  const hero = art.hero?.path ?? `/art/${slug}.jpg`;
  const logo = art.logo?.path;

  return (
    <Link
      href={`/games/${slug}`}
      aria-label={name}
      className="group relative block aspect-[23/10] overflow-hidden rounded-2xl bg-[#171a21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22d3ee]"
    >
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
    </Link>
  );
}
