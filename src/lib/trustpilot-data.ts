import { cacheLife } from "next/cache";

import {
  LAST_VERIFIED_TRUSTPILOT_SUMMARY,
  parseTrustpilotWidgetData,
  trustpilotWidgetDataUrl,
  type TrustpilotSummary,
} from "@/lib/trustpilot";

async function fetchLiveTrustpilotSummary(): Promise<TrustpilotSummary> {
  "use cache";
  cacheLife("hours");

  const response = await fetch(trustpilotWidgetDataUrl(), {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Trustpilot widget data returned ${response.status}`);
  }

  const parsed = parseTrustpilotWidgetData(await response.json());
  if (!parsed) {
    throw new Error("Trustpilot widget data was missing review counts");
  }
  return parsed;
}

export async function getTrustpilotSummary(): Promise<TrustpilotSummary> {
  try {
    return await fetchLiveTrustpilotSummary();
  } catch {
    return LAST_VERIFIED_TRUSTPILOT_SUMMARY;
  }
}
