import { Suspense } from "react";

import { HomeBrowse } from "@/components/home-browse";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-sm text-muted-foreground">Loading games…</p>}>
      <HomeBrowse />
    </Suspense>
  );
}
