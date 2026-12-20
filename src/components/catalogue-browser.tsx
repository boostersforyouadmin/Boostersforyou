"use client";

import { useState } from "react";

import { PagedServices, type ServiceCardData } from "@/components/paged-services";

export type CatalogueTab = {
  slug: string;
  name: string;
  services: ServiceCardData[];
};

export function CatalogueBrowser({ gameSlug, categories }: { gameSlug: string; categories: CatalogueTab[] }) {
  const [active, setActive] = useState(categories[0]?.slug ?? "");
  const current = categories.find((category) => category.slug === active) ?? categories[0];
  if (!current) return null;

  return (
    <div className="mt-6 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
      <div className="flex gap-2 overflow-x-auto pb-2 lg:hidden">
        {categories.map((category) => (
          <button
            key={category.slug}
            type="button"
            aria-pressed={category.slug === current.slug}
            onClick={() => setActive(category.slug)}
            className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold ${category.slug === current.slug ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "border border-white/15 text-white"}`}
          >
            {category.name}
          </button>
        ))}
      </div>
      <nav className="hidden lg:block" aria-label="Categories">
        <ul className="sticky top-24 space-y-1">
          {categories.map((category) => (
            <li key={category.slug}>
              <button
                type="button"
                aria-pressed={category.slug === current.slug}
                onClick={() => setActive(category.slug)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold ${category.slug === current.slug ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "text-[#c5ced6] hover:bg-white/5 hover:text-white"}`}
              >
                <span className="min-w-0 truncate">{category.name}</span>
                <span className="text-xs opacity-70">{category.services.length}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <section className="min-w-0">
        <h2 className="text-xl font-extrabold text-white">{current.name}</h2>
        <p className="mt-1 text-sm text-[#c5ced6]">{current.services.length} services</p>
        <PagedServices gameSlug={gameSlug} services={current.services} />
      </section>
    </div>
  );
}
