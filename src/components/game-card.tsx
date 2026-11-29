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
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0f1115]/35 via-[#0f1115]/25 to-[#0f1115]/70" />
      {logo ? (
        <span className="pointer-events-none absolute inset-[14%]">
          <Image src={logo} alt="" fill sizes="(max-width: 768px) 40vw, 280px" className="object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.7)]" />
        </span>
      ) : art.logoInArt ? null : (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center px-[8%]">
          <span className="text-center text-[clamp(0.8rem,2.1vw,1.45rem)] leading-none font-extrabold tracking-[0.06em] text-white uppercase drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
            {name}
          </span>
        </span>
      )}
    </Link>
  );
}
