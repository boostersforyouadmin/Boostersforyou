"use client";

import { createContext, useContext, useEffect, useState } from "react";

import {
  LAST_VERIFIED_TRUSTPILOT_SUMMARY,
  parseTrustpilotWidgetData,
  trustpilotWidgetDataUrl,
  type TrustpilotSummary,
} from "@/lib/trustpilot";

const TrustpilotContext = createContext<TrustpilotSummary>(LAST_VERIFIED_TRUSTPILOT_SUMMARY);

export function TrustpilotProvider({
  summary,
  children,
}: {
  summary: TrustpilotSummary;
  children: React.ReactNode;
}) {
  const [value, setValue] = useState(summary);

  useEffect(() => {
    let cancelled = false;

    fetch(trustpilotWidgetDataUrl())
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        const live = parseTrustpilotWidgetData(payload);
        if (!cancelled && live) setValue(live);
      })
      .catch(() => {
        // Keep the server-rendered Trustpilot counts when the public widget data cannot be read.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return <TrustpilotContext.Provider value={value}>{children}</TrustpilotContext.Provider>;
}

export function useTrustpilotSummary() {
  return useContext(TrustpilotContext);
}
