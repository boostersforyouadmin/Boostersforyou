import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { supportsCategory, type CategoryId } from "@/lib/game-schemas";
import { Suspense } from "react";

import { Configurator } from "@/components/configurator";
import { ServiceStory } from "@/components/service-story";
import { ServiceOffer } from "@/components/service-offer";
import { ArtSlot } from "@/components/art-slot";
import { allOffers, getOffer } from "@/lib/catalog";
import { getCatalogueService } from "@/lib/game-catalogue";

type ServicePageProps = {
  params: Promise<{ slug: string; service: string }>;
};

export function generateStaticParams() {
  return allOffers();
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug, service } = await params;
  const catalogueOffer = getCatalogueService(slug, service);
  if (catalogueOffer) {
    return { title: `${catalogueOffer.game.name} ${catalogueOffer.service.name}`, description: catalogueOffer.service.summary };
  }
  const offer = getOffer(slug, service);
  if (!offer) return { title: "Service not found" };
  return {
    title: `${offer.game.name} ${offer.service.name}`,
    description: `${offer.service.blurb} Example prices.`,
  };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug, service } = await params;
  const category = service === "currency" || service === "accounts" || service === "coaching" || service === "boosting" ? (service as CategoryId) : null;
  if (category && !supportsCategory(slug, category)) redirect(`/games/${slug}`);
  const catalogueOffer = getCatalogueService(slug, service);
  if (catalogueOffer) return <ServiceOffer game={catalogueOffer.game} service={catalogueOffer.service} />;
  const offer = getOffer(slug, service);
  if (!offer) notFound();

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 pt-6">
        <div className="relative h-48 overflow-hidden rounded-3xl">
          <ArtSlot
            src={`/art/${offer.game.slug}/${offer.service.slug}.webp`}
            seed={offer.game.slug}
            variant={offer.service.slug}
            alt=""
            sizes="768px"
          />
        </div>
      </div>
      <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Loading the configurator…</p>}>
        <Configurator offer={offer} />
      </Suspense>
      <ServiceStory game={offer.game} service={offer.service} />
    </>
  );
}
