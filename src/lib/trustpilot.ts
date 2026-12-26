export const TRUSTPILOT_REVIEW_URL = "https://www.trustpilot.com/review/boostersforyou.com";
export const DEFAULT_TRUSTPILOT_BUSINESS_UNIT_ID = "6b0c30cfecd1f56306682523";
// Review Collector is the only TrustBox this business unit can read. Display widgets are unavailable.
export const TRUSTPILOT_WIDGET_DATA_TEMPLATE_ID = "56278e9abfbbba0bdcd568bc";

export type TrustpilotReviewCounts = {
  total: number;
  oneStar: number;
  twoStars: number;
  threeStars: number;
  fourStars: number;
  fiveStars: number;
};

export type TrustpilotSummary = {
  reviewCount: number;
  averageStars: number;
};

// Last public widget payload read for this business unit: 1 review, and that review is 5 stars.
export const LAST_VERIFIED_TRUSTPILOT_SUMMARY: TrustpilotSummary = {
  reviewCount: 1,
  averageStars: 5,
};

export function trustpilotBusinessUnitId() {
  return process.env.NEXT_PUBLIC_TRUSTPILOT_BUSINESS_UNIT_ID?.trim() || DEFAULT_TRUSTPILOT_BUSINESS_UNIT_ID;
}

export function trustpilotWidgetDataUrl(businessUnitId = trustpilotBusinessUnitId()) {
  const params = new URLSearchParams({
    businessUnitId,
    locale: "en-US",
  });
  return `https://widget.trustpilot.com/trustbox-data/${TRUSTPILOT_WIDGET_DATA_TEMPLATE_ID}?${params.toString()}`;
}

function asCount(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

export function readTrustpilotReviewCounts(value: unknown): TrustpilotReviewCounts | null {
  if (!value || typeof value !== "object") return null;
  const counts = value as Record<string, unknown>;
  const total = asCount(counts.total);
  const oneStar = asCount(counts.oneStar);
  const twoStars = asCount(counts.twoStars);
  const threeStars = asCount(counts.threeStars);
  const fourStars = asCount(counts.fourStars);
  const fiveStars = asCount(counts.fiveStars);
  if (
    total === null ||
    oneStar === null ||
    twoStars === null ||
    threeStars === null ||
    fourStars === null ||
    fiveStars === null
  ) {
    return null;
  }
  return { total, oneStar, twoStars, threeStars, fourStars, fiveStars };
}

export function averageStarsFromCounts(counts: TrustpilotReviewCounts) {
  if (counts.total <= 0) return 0;
  const weighted =
    counts.oneStar * 1 +
    counts.twoStars * 2 +
    counts.threeStars * 3 +
    counts.fourStars * 4 +
    counts.fiveStars * 5;
  return weighted / counts.total;
}

export function parseTrustpilotWidgetData(payload: unknown): TrustpilotSummary | null {
  if (!payload || typeof payload !== "object") return null;
  const data = payload as Record<string, unknown>;
  const unit = data.businessUnit && typeof data.businessUnit === "object" ? (data.businessUnit as Record<string, unknown>) : null;
  const counts = readTrustpilotReviewCounts(unit?.numberOfReviews);
  if (!counts) return null;
  return {
    reviewCount: counts.total,
    averageStars: averageStarsFromCounts(counts),
  };
}

export function formatTrustpilotStars(averageStars: number) {
  const rounded = Math.round(averageStars * 10) / 10;
  const label = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${label} ${rounded === 1 ? "star" : "stars"}`;
}

export function formatTrustpilotReviewCount(reviewCount: number) {
  return `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`;
}

export function filledTrustpilotStars(averageStars: number) {
  if (averageStars <= 0) return 0;
  return Math.min(5, Math.max(1, Math.round(averageStars)));
}
