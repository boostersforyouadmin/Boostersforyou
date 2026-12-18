import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AccountListings } from "@/components/account-listings";
import { accountGames, listingsFor } from "@/lib/accounts";

type GameAccountsPageProps = {
  params: Promise<{ game: string }>;
};

export function generateStaticParams() {
  return accountGames().map((game) => ({ game: game.slug }));
}

export async function generateMetadata({ params }: GameAccountsPageProps): Promise<Metadata> {
  const { game } = await params;
  const match = accountGames().find((item) => item.slug === game);
  if (!match) return { title: "Accounts" };
  return { title: `${match.name} accounts`, description: `Example ${match.name} account listings.` };
}

export default async function GameAccountsPage({ params }: GameAccountsPageProps) {
  const { game } = await params;
  const match = accountGames().find((item) => item.slug === game);
  const listings = listingsFor(game);
  if (!match || listings.length === 0) notFound();
  const regions = [...new Set(listings.map((listing) => listing.region))].join(" and ");

  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-6">
      <p className="text-sm text-[#c5ced6]">
        <Link href="/accounts" className="text-[#22d3ee] hover:underline">
          Accounts
        </Link>
        <span aria-hidden="true"> / </span>
        {match.name}
      </p>
      <div className="relative mt-4 h-48 overflow-hidden rounded-3xl sm:h-56">
        <Image src={match.art} alt="" fill priority sizes="100vw" className="object-cover object-[center_30%] brightness-[0.45]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0f1115] via-[#0f1115]/75 to-[#0f1115]/20" />
        <div className="absolute inset-0 flex flex-col justify-end p-5">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#f4f7f8] [text-shadow:0_2px_16px_rgba(0,0,0,0.9)] sm:text-4xl">{match.name} accounts</h1>
          <p className="mt-1 text-sm text-[#d5dee6]">
            {match.count} accounts · {regions}
          </p>
        </div>
      </div>
      <AccountListings listings={listings} />
    </article>
  );
}
