"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { crispSection } from "@/lib/crisp";

declare global {
  interface Window {
    $crisp?: unknown[];
    CRISP_WEBSITE_ID?: string;
  }
}

export function CrispSection() {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");

  useEffect(() => {
    const section = crispSection(pathname, tab);
    if (!section) return;
    window.$crisp = window.$crisp || [];
    window.$crisp.push(["set", "session:segments", [[section], true]]);
  }, [pathname, tab]);

  return null;
}
