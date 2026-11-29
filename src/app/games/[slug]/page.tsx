import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CatalogueGamePage } from "@/components/catalogue-game-page";
import { GameBoard } from "@/components/game-board";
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
  const kinds = [...new Set(game.services.map((service) => service.category.toLowerCase()))].slice(0, 3);

  return (
    <article className="relative -mt-16 pb-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[480px] overflow-hidden">
        <Image
          src={hero}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_35%] brightness-[0.3] saturate-[0.4] max-md:opacity-60"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(15,17,21,0.2)_0%,rgba(15,17,21,0.55)_46%,#0f1115_100%)]" />
      </div>
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-[4.75rem]">
        <p className="text-sm text-[#c5ced6]">
          <Link href="/games" className="text-[#22d3ee] hover:underline">
            Games
          </Link>
          <span aria-hidden="true"> / </span>
          {game.name}
        </p>
        <h1 className="mt-3">
          {art.logo?.path ? (
            <span className="relative block h-24 w-full max-w-md sm:h-28">
              <Image src={art.logo.path} alt={game.name} fill sizes="380px" className="object-contain object-left" />
            </span>
          ) : (
            <span className="block text-4xl font-extrabold tracking-tight text-white sm:text-5xl">{game.name}</span>
          )}
        </h1>
        <p className="mt-3 max-w-xl text-sm text-[#d5dee6] sm:text-base">
          {kinds.join(", ")} and more, played by hand.
        </p>
      </div>
      <div className="relative z-10 mx-auto mt-4 w-full max-w-6xl px-4">
        <GameBoard game={game} />
      </div>
    </article>
  );
}
