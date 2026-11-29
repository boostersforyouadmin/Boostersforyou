import type { Metadata } from "next";

import { GameCatalogue } from "@/components/game-catalogue";
import { SectionTabs } from "@/components/section-tabs";

export const metadata: Metadata = {
  title: "Games",
  description: "Every game on the Boostersforyou desk.",
};

export default function GamesPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-2">
        <SectionTabs active="boosting" />
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white">Games</h1>
        <p className="mt-2 text-sm text-muted-foreground">Prices inside each title are examples.</p>
      </section>
      <GameCatalogue />
    </>
  );
}
