"use client";

import {
  filledTrustpilotStars,
  formatTrustpilotReviewCount,
  formatTrustpilotStars,
  TRUSTPILOT_REVIEW_URL,
} from "@/lib/trustpilot";
import { useTrustpilotSummary } from "@/lib/trustpilot-context";

function TrustpilotStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M12 2.4 14.7 9h6.9l-5.6 4.1 2.1 6.5L12 15.8 5.9 19.6 8 13.1 2.4 9h6.9L12 2.4Z"
      />
    </svg>
  );
}

export function TrustpilotWidget() {
  const summary = useTrustpilotSummary();
  const starsLabel = formatTrustpilotStars(summary.averageStars);
  const reviewLabel = formatTrustpilotReviewCount(summary.reviewCount);
  const filled = filledTrustpilotStars(summary.averageStars);
  const ratingLine =
    summary.reviewCount > 0 ? `${starsLabel} · ${reviewLabel}` : "Read reviews on Trustpilot";

  return (
    <a
      href={TRUSTPILOT_REVIEW_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Trustpilot, ${ratingLine}`}
      className="inline-flex h-[52px] w-[202px] flex-col justify-center rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-3 text-left no-underline"
    >
      <span className="flex items-center gap-1.5 text-[13px] font-bold leading-none text-[#f8fafc]">
        <TrustpilotStar className="size-3.5 text-[#00b67a]" />
        Trustpilot
      </span>
      <span className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold leading-none text-[#c5ced6]">
        {summary.reviewCount > 0 ? (
          <span className="flex items-center gap-px text-[#00b67a]" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <TrustpilotStar key={index} className={`size-2.5 ${index < filled ? "" : "opacity-25"}`} />
            ))}
          </span>
        ) : null}
        {ratingLine}
      </span>
    </a>
  );
}
