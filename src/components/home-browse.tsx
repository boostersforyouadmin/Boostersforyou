"use client";

import { useSearchParams } from "next/navigation";

import { HomeTrust } from "@/components/home-trust";
import { SectionBrowse } from "@/components/section-browse";

export function HomeBrowse() {
  const accounts = useSearchParams().get("tab") === "accounts";

  if (accounts) return <SectionBrowse section="accounts" />;

  return (
    <SectionBrowse section="boosting" limit={10} showAllHref="/games">
      <HomeTrust />
    </SectionBrowse>
  );
}
