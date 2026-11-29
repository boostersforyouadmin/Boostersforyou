import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AccountPurchase } from "@/components/account-purchase";
import { Price } from "@/components/price";
import { accountListings, getListing, listingLine } from "@/lib/accounts";

type ListingPageProps = {
  params: Promise<{ game: string; id: string }>;
};

export function generateStaticParams() {
  return accountListings.map((listing) => ({ game: listing.gameSlug, id: listing.id }));
}

export async function generateMetadata({ params }: ListingPageProps): Promise<Metadata> {
  const { game, id } = await params;
  const listing = getListing(game, id);
  if (!listing) return { title: "Account listing" };
  return { title: `${listing.gameName} ${listing.rank}`, description: listing.blurb };
}

export default async function ListingPage({ params }: ListingPageProps) {
  const { game, id } = await params;
  const listing = getListing(game, id);
  if (!listing) notFound();

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-6">
      <p className="text-sm text-[#c5ced6]">
        <Link href="/accounts" className="text-[#22d3ee] hover:underline">
          Accounts
        </Link>
        <span aria-hidden="true"> / </span>
        <Link href={`/accounts/${listing.gameSlug}`} className="text-[#22d3ee] hover:underline">
          {listing.gameName}
        </Link>
      </p>
      <div className="relative mt-4 h-48 overflow-hidden rounded-3xl">
        <Image src={`/art/real/${listing.gameSlug}-hero.jpg`} alt="" fill sizes="768px" className="object-cover brightness-50" />
      </div>
      <p className="mt-5 text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Example listing</p>
      <h1 className="mt-1 text-3xl font-extrabold text-white">{listing.rank}</h1>
      <p className="mt-2 text-[#c5ced6]">{listing.gameName}</p>
      <p className="mt-3 text-sm text-white">{listingLine(listing)}</p>
      <p className="mt-3 text-sm leading-6 text-[#c5ced6]">{listing.blurb}</p>
      <p className="mt-4 text-2xl font-extrabold text-white"><Price aud={listing.priceAud} /></p>
      <AccountPurchase listing={listing} />
    </article>
  );
}
