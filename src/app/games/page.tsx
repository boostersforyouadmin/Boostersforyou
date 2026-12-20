import type { Metadata } from "next";
import { Suspense } from "react";

import { HomeBrowse } from "@/components/home-browse";

export const metadata: Metadata = {
  title: "Games",
  description: "Every game on the Boostersforyou desk.",
};

export default function GamesPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading games…</p>}>
      <HomeBrowse />
    </Suspense>
  );
}
