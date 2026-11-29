import Link from "next/link";

import { GameMark } from "@/components/game-mark";
import { SectionHeading } from "@/components/section-heading";
import { Badge } from "@/components/ui/badge";
import { featuredService, games } from "@/lib/games";
import { Price } from "@/components/price";

export function GamesGrid() {
  return (
    <section id="games" className="scroll-mt-20 py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHeading eyebrow="Games" title="Ten ladders the desk actually books.">
          Rank boosts where the game has them. Raids, unlocks, and coaching
          where that is what people pay for. Open a card for the services and
          the sample prices.
        </SectionHeading>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {games.map((game) => {
            const lead = featuredService(game);
            return (
              <li key={game.slug}>
                <Link
                  href={`/games/${game.slug}`}
                  className="group flex h-full flex-col rounded-2xl bg-card p-5 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:ring-primary/45"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className="grid size-12 place-items-center rounded-xl text-background"
                      style={{ background: game.accent }}
                    >
                      <GameMark slug={game.slug} className="size-7" />
                    </span>
                    <Badge variant="outline" className="border-white/15 text-muted-foreground">
                      {game.genre}
                    </Badge>
                  </div>
                  <h3 className="mt-5 font-heading text-2xl font-medium tracking-tight">
                    {game.name}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {game.blurb}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {game.services.slice(0, 3).map((service) => (
                      <li
                        key={service.id}
                        className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-foreground/80"
                      >
                        {service.name}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 flex items-end justify-between gap-3 border-t border-white/8 pt-4 text-sm">
                    <span>
                      <span className="block font-mono text-[0.62rem] tracking-[0.14em] text-amber-200 uppercase">
                        Placeholder
                      </span>
                      <span className="text-foreground">
                        Example from <Price aud={lead.exampleFromAud} /> {lead.unit}
                      </span>
                    </span>
                    <span className="text-primary transition group-hover:translate-x-0.5">
                      Services
                    </span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
