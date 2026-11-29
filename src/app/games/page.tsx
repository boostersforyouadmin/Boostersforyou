import type { Metadata } from "next";

import { GameCatalogue } from "@/components/game-catalogue";

export const metadata: Metadata = {
  title: "Games",
  description: "Every game on the Boostersforyou desk.",
};

export default function GamesPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-white">Games</h1>
      <p className="mt-2 text-sm text-muted-foreground">Prices inside each title are examples.</p>
      <GameCatalogue />
    </div>
  );
}
