"use client";

import { useSearchParams } from "next/navigation";

import { HomeDirectory } from "@/components/home-directory";

export function HomeBrowse() {
  useSearchParams();
  return <HomeDirectory />;
}
