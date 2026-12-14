import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogueGamePage } from "@/components/catalogue-game-page";
import { OfferBoard } from "@/components/offer-board";
import { games, getGame } from "@/lib/catalog";
import { getGameCatalogue } from "@/lib/game-catalogue";
import type { OfferKind } from "@/lib/buyer-market";
import { realArt } from "@/lib/real-art";

type GamePageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
};

function sectionTab(value: string | undefined): OfferKind {
  if (value === "accounts" || value === "currency" || value === "coaching" || value === "boosting") return value;
  return "boosting";
}

export function generateStaticParams() {
  return games.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) return { title: "Game not found" };
  return { title: game.name, description: game.blurb };
}

export default async function GamePage({ params, searchParams }: GamePageProps) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const initialTab = sectionTab(tab);
  const catalogue = getGameCatalogue(slug);
  if (catalogue) return <CatalogueGamePage game={catalogue} initialTab={initialTab} />;
  const game = getGame(slug);
  if (!game) notFound();
  const art = realArt(game.slug);
  const hero = art.hero?.path ?? `/art/${game.slug}.jpg`;
  const thumb = art.hero?.path ?? art.logo?.path ?? hero;

  return <OfferBoard gameSlug={game.slug} gameName={game.name} hero={hero} thumb={thumb} initialTab={initialTab} />;
}
