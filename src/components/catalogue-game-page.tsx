import Link from "next/link";

import { CatalogueBrowser } from "@/components/catalogue-browser";
import { type ServiceCardData } from "@/components/paged-services";
import { type GameCatalogue } from "@/lib/game-catalogue";

export function CatalogueGamePage({ game }: { game: GameCatalogue }) {
  const tabs = game.categories.map((category) => ({
    slug: category.slug,
    name: category.name,
    services: category.services.map(cardOf),
  }));

  return (
    <article className="mx-auto w-full max-w-7xl px-4 py-6">
      <div className="min-w-0">
        {game.versions.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto">
            {game.versions.map((version) => (
              <Link
                key={version.slug}
                href={`/games/${version.slug}`}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold ${version.slug === game.slug ? "bg-[#22d3ee] text-[#041316]" : "border border-white/15 text-[#c5ced6]"}`}
              >
                {version.label}
              </Link>
            ))}
          </div>
        ) : null}
        <h1 className={`${game.versions.length > 1 ? "mt-5" : ""} text-3xl font-extrabold tracking-tight text-white sm:text-4xl`}>{game.name}</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#d5dee6] sm:text-base">{game.intro}</p>
        <p className="mt-2 text-sm font-semibold text-[#22d3ee]">{game.trust}</p>
        <CatalogueBrowser gameSlug={game.slug} categories={tabs} />

        <section className="mt-12 grid gap-4 sm:grid-cols-3">
          {game.info.map((item) => (
            <div key={item.title} className="rounded-2xl border border-white/10 bg-[#171a21] p-4">
              <h2 className="font-bold text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{item.body}</p>
            </div>
          ))}
        </section>
        <section className="mt-10">
          <h2 className="text-xl font-extrabold text-white">FAQ</h2>
          <div className="mt-3 space-y-2">
            {game.faq.map((item) => (
              <details key={item.q} className="rounded-xl border border-white/10 bg-[#171a21] px-4 py-3">
                <summary className="cursor-pointer font-semibold text-white">{item.q}</summary>
                <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}

function cardOf(service: GameCatalogue["categories"][number]["services"][number]): ServiceCardData {
  return {
    slug: service.slug,
    name: service.name,
    badge: service.badge,
    liveSchedule: service.liveSchedule,
    todo: service.todo,
    image: service.image,
    bullets: service.bullets,
    priceFromUsd: service.priceFromUsd,
    fixedPrice: service.fixedPrice,
  };
}
