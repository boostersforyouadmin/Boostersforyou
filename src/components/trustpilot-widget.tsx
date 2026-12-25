"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

import { useHydrated } from "@/lib/hydrated";

const SCRIPT_SRC = "https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js";
const REVIEW_URL = "https://www.trustpilot.com/review/boostersforyou.com";
const DEFAULT_BUSINESS_UNIT_ID = "6b0c30cfecd1f56306682523";
const DEFAULT_TEMPLATE_ID = "56278e9abfbbba0bdcd568bc";

type TrustpilotWindow = Window & {
  Trustpilot?: { loadFromElement: (element: HTMLElement, force?: boolean) => void };
};

export function TrustpilotWidget({ plain = false }: { plain?: boolean }) {
  const businessUnitId = process.env.NEXT_PUBLIC_TRUSTPILOT_BUSINESS_UNIT_ID?.trim() || DEFAULT_BUSINESS_UNIT_ID;
  const templateId = process.env.NEXT_PUBLIC_TRUSTPILOT_TEMPLATE_ID?.trim() || DEFAULT_TEMPLATE_ID;
  const ref = useRef<HTMLDivElement>(null);
  // Trustpilot's bootstrap rewrites .trustpilot-widget nodes as soon as it runs.
  // Keep that class off until this instance has hydrated so a widget still
  // waiting on a Suspense boundary is not rewritten under React.
  const hydrated = useHydrated();

  useEffect(() => {
    if (!hydrated) return;
    function load() {
      const element = ref.current;
      const trustpilot = (window as TrustpilotWindow).Trustpilot;
      if (!element || !trustpilot) return;
      trustpilot.loadFromElement(element);
    }
    load();
    window.addEventListener("trustpilot-loaded", load);
    return () => window.removeEventListener("trustpilot-loaded", load);
  }, [businessUnitId, hydrated, templateId]);

  return (
    <div className={plain ? "w-full max-w-sm" : "w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3"}>
      <Script
        src={SCRIPT_SRC}
        strategy="afterInteractive"
        onLoad={() => window.dispatchEvent(new Event("trustpilot-loaded"))}
      />
      <div
        ref={ref}
        className={hydrated ? "trustpilot-widget" : undefined}
        data-locale="en-US"
        data-template-id={templateId}
        data-businessunit-id={businessUnitId}
        data-style-height="52px"
        data-style-width="100%"
        data-theme="dark"
      >
        <a href={REVIEW_URL} target="_blank" rel="noopener noreferrer">
          Trustpilot
        </a>
      </div>
    </div>
  );
}
