import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CurrencyListings } from "@/components/currency-market";
import { currencyListings, getCurrencyGame } from "@/lib/currency-market";
import { hasCurrencyTypeChoice } from "@/lib/game-schemas";

type CurrencyPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return currencyListings.map((listing) => ({ slug: listing.slug }));
}

export async function generateMetadata({ params }: CurrencyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = getCurrencyGame(slug);
  if (!listing) return { title: "Currency not found" };
  return { title: hasCurrencyTypeChoice(listing.slug) ? `${listing.name} currency` : `${listing.name} ${listing.currency}` };
}

export default async function CurrencyGamePage({ params }: CurrencyPageProps) {
  const { slug } = await params;
  const listing = getCurrencyGame(slug);
  if (!listing) notFound();
  return <CurrencyListings game={listing} />;
}
