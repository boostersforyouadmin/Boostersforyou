"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";

const SCRIPT_SRC = "https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js";
const DOMAIN = "boostersforyou.com";
const REVIEW_URL = `https://www.trustpilot.com/review/${DOMAIN}`;

/** Official TrustBox template ids from Trustpilot's embed snippets. */
const TEMPLATES = {
  collector: { id: "56278e9abfbbba0bdcd568bc", height: "52px" },
  mini: { id: "5419b6a8b0d04a076446a9ad", height: "150px" },
} as const;

type TrustpilotWindow = Window & {
  Trustpilot?: { loadFromElement: (element: HTMLElement, force?: boolean) => void };
};

export function TrustpilotWidget({ variant = "mini" }: { variant?: keyof typeof TEMPLATES }) {
  const businessUnitId = process.env.NEXT_PUBLIC_TRUSTPILOT_BUSINESS_UNIT_ID?.trim();
  const preset = TEMPLATES[variant];
  const templateId = process.env.NEXT_PUBLIC_TRUSTPILOT_TEMPLATE_ID?.trim() || preset.id;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!businessUnitId) return;
    function load() {
      const element = ref.current;
      const trustpilot = (window as TrustpilotWindow).Trustpilot;
      if (!element || !trustpilot) return;
      trustpilot.loadFromElement(element, true);
    }
    load();
    window.addEventListener("trustpilot-loaded", load);
    return () => window.removeEventListener("trustpilot-loaded", load);
  }, [businessUnitId, templateId]);

  if (!businessUnitId) return <TrustpilotReviewLink />;

  return (
    <div className="w-full max-w-sm">
      <Script
        src={SCRIPT_SRC}
        strategy="lazyOnload"
        onLoad={() => window.dispatchEvent(new Event("trustpilot-loaded"))}
      />
      <div
        ref={ref}
        className="trustpilot-widget"
        data-locale="en-US"
        data-template-id={templateId}
        data-businessunit-id={businessUnitId}
        data-style-height={preset.height}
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

function TrustpilotReviewLink() {
  return (
    <a
      href={REVIEW_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-[#171a21] px-4 text-sm font-semibold text-white hover:border-[#00b67a]"
    >
      <svg viewBox="0 0 24 24" className="size-4 fill-[#00b67a]" aria-hidden="true">
        <path d="m12 2 2.2 6.6H21l-5.4 4 2.1 6.6L12 15.6 6.3 19.2 8.4 12.6 3 8.6h6.8L12 2Z" />
      </svg>
      Review us on Trustpilot
    </a>
  );
}
