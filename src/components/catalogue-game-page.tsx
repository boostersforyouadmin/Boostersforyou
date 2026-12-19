import { OfferBoard } from "@/components/offer-board";
import { type GameCatalogue } from "@/lib/game-catalogue";
import { realArt } from "@/lib/real-art";

export function CatalogueGamePage({ game }: { game: GameCatalogue }) {
  const art = realArt(game.slug);
  const hero = art.hero?.path ?? `/art/${game.slug}.jpg`;
  const thumb = art.hero?.path ?? art.logo?.path ?? hero;

  return (
    <article>
      <OfferBoard gameSlug={game.slug} gameName={game.name} hero={hero} thumb={thumb} versions={game.versions} />
    </article>
  );
}
