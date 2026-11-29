import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CoachingListings } from "@/components/coaching-listings";
import { coachingGames, getCoachingGame } from "@/lib/coaching";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return coachingGames.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getCoachingGame(slug);
  return { title: game ? `${game.name} coaching` : "Coaching" };
}

export default async function CoachingGamePage({ params }: PageProps) {
  const { slug } = await params;
  const game = getCoachingGame(slug);
  if (!game) notFound();
  return <CoachingListings slug={game.slug} name={game.name} />;
}
