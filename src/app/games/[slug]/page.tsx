import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogueGamePage } from "@/components/catalogue-game-page";
import { OfferBoard } from "@/components/offer-board";
import { games, getGame } from "@/lib/catalog";
import { getGameCatalogue } from "@/lib/game-catalogue";
import { realArt } from "@/lib/real-art";

type GamePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return games.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) return { title: "Game not found" };
  return { title: game.name, description: game.blurb };
}

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const catalogue = getGameCatalogue(slug);
  if (catalogue) return <CatalogueGamePage game={catalogue} />;
  const game = getGame(slug);
  if (!game) notFound();
  const art = realArt(game.slug);
  const hero = art.hero?.path ?? `/art/${game.slug}.jpg`;
  const thumb = art.hero?.path ?? art.logo?.path ?? hero;

  return <OfferBoard gameSlug={game.slug} gameName={game.name} hero={hero} thumb={thumb} />;
}
