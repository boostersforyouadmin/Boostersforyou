import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { SectionTabs } from "@/components/section-tabs";
import { coachingGames } from "@/lib/coaching";

export const metadata: Metadata = {
  title: "Coaching",
  description: "Book an approved coach by the hour. Payment is held until the session is confirmed.",
};

export default function CoachingPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-2">
        <SectionTabs active="coaching" />
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Approved coaches</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Coaching</h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          Pick a game, then book a session with an approved coach. Payment is held until you confirm the session.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/coaching/apply" className="inline-flex h-11 items-center rounded-xl border border-[#22d3ee]/70 px-4 text-sm font-bold text-[#22d3ee]">Apply to coach</Link>
          <Link href="/coaching/desk" className="inline-flex h-11 items-center rounded-xl border border-white/15 px-4 text-sm font-bold text-white">Coach dashboard</Link>
        </div>
      </section>
      <ul className="mx-auto mt-4 grid w-full max-w-7xl grid-cols-2 gap-3 px-4 pb-24 md:grid-cols-3 xl:grid-cols-4">
        {coachingGames.map((game) => (
          <li key={game.slug}>
            <Link href={`/coaching/${game.slug}`} className="block overflow-hidden rounded-2xl border border-white/10 bg-[#171a21]">
              <span className="relative block aspect-[16/10] bg-[#0f1115]">
                {game.art ? <Image src={game.art} alt="" fill sizes="(max-width: 768px) 46vw, 22vw" className="object-cover brightness-75" /> : null}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f1115] via-[#0f1115]/15 to-transparent" />
              </span>
              <span className="block px-3 py-3 font-bold text-white">{game.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
