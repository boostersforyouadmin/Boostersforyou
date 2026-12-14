import { Suspense } from "react";

import { SearchResults } from "@/components/search-results";

export const metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-7xl px-4 py-10 text-sm text-[#c5ced6]">Searching…</p>}>
      <SearchResults />
    </Suspense>
  );
}
