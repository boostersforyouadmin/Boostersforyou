import { OfferBoard } from "@/components/offer-board";
import { type GameCatalogue } from "@/lib/game-catalogue";
import { realArt } from "@/lib/real-art";

export function CatalogueGamePage({ game }: { game: GameCatalogue }) {
  const art = realArt(game.slug);
  const hero = art.hero?.path ?? `/art/${game.slug}.jpg`;
  return (
    <article>
      <OfferBoard gameSlug={game.slug} gameName={game.name} hero={hero} logo={art.logo?.path ?? null} versions={game.versions} />
    </article>
  );
}
