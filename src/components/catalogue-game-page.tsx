import { OfferBoard } from "@/components/offer-board";
import type { OfferKind } from "@/lib/buyer-market";
import { type GameCatalogue } from "@/lib/game-catalogue";
import { realArt } from "@/lib/real-art";

export function CatalogueGamePage({ game, initialTab }: { game: GameCatalogue; initialTab?: OfferKind }) {
  const art = realArt(game.slug);
  const hero = art.hero?.path ?? `/art/${game.slug}.jpg`;
  const thumb = art.hero?.path ?? art.logo?.path ?? hero;

  return (
    <article>
      <OfferBoard gameSlug={game.slug} gameName={game.name} hero={hero} thumb={thumb} versions={game.versions} initialTab={initialTab} />
      <div className="mx-auto w-full max-w-7xl px-4 pb-24">
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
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
