import Link from "next/link";

import { OfferBoard } from "@/components/offer-board";
import { type GameCatalogue } from "@/lib/game-catalogue";

export function CatalogueGamePage({ game }: { game: GameCatalogue }) {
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
        <p className="mt-4 text-sm text-[#c5ced6]">
          <Link href="/games" className="text-[#22d3ee] hover:underline">
            Games
          </Link>
          <span aria-hidden="true"> / </span>
          {game.name}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{game.name}</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#d5dee6] sm:text-base">Seller offers for this game. Click a seller’s name to open their profile.</p>
        <p className="mt-2 text-sm font-semibold text-[#22d3ee]">{game.trust}</p>
        <OfferBoard gameSlug={game.slug} />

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
