/** Change payout numbers here. Every seller-facing screen and the payout math read this file. */

export const PAYOUT = {
  boosting: {
    keep: 0.7,
    topKeep: 0.75,
    topMinOrders: 100,
    topMinPositive: 0.98,
  },
  coaching: {
    keep: 0.9,
  },
  currency: {
    keep: 0.95,
    topKeep: 0.97,
    topMinSales: 100,
    topMinPositive: 0.98,
  },
  accounts: {
    keep: 0.95,
    topKeep: 0.97,
    topMinSales: 100,
    topMinPositive: 0.98,
  },
  /** Workers keep every tip. The site does not take a cut. */
  tips: {
    keep: 1,
  },
  withdraw: {
    minCompletedOrders: 5,
    minAccountAgeDays: 7,
    clearingDays: 7,
    /** 1 = Monday, in UTC. */
    payoutWeekday: 1,
  },
} as const;

function feeFromKeep(keep: number) {
  return Math.round((1 - keep) * 100) / 100;
}

/** Site fee on currency and account sales. Top sellers pay the lower fee. */
export const SELLER_COMMISSION = {
  standardRate: feeFromKeep(PAYOUT.currency.keep),
  topRankedRate: feeFromKeep(PAYOUT.currency.topKeep),
  topRankedMinSales: PAYOUT.currency.topMinSales,
  topRankedMinPositive: PAYOUT.currency.topMinPositive,
} as const;

/** Buyer payment hold before an unconfirmed order releases. Separate from worker clearing. */
export const AUTO_RELEASE_HOURS = 24;

export const COACHING_FEE_RATE = feeFromKeep(PAYOUT.coaching.keep);

export function keepPercent(rate: number) {
  return Math.round(rate * 100);
}

export function commissionRate(completedSales: number, positiveRate: number) {
  const top =
    completedSales >= SELLER_COMMISSION.topRankedMinSales &&
    positiveRate >= SELLER_COMMISSION.topRankedMinPositive;
  return top ? SELLER_COMMISSION.topRankedRate : SELLER_COMMISSION.standardRate;
}

export function isTopRanked(completedSales: number, positiveRate: number) {
  return commissionRate(completedSales, positiveRate) === SELLER_COMMISSION.topRankedRate;
}

export function boostingKeep(completedOrders: number, positiveRate: number) {
  const top =
    completedOrders >= PAYOUT.boosting.topMinOrders && positiveRate >= PAYOUT.boosting.topMinPositive;
  return top ? PAYOUT.boosting.topKeep : PAYOUT.boosting.keep;
}

export function currencyKeep(completedSales: number, positiveRate: number) {
  return 1 - commissionRate(completedSales, positiveRate);
}

/** A tip is paid in full. Zero or a bad amount stays zero. */
export function tipPayout(amountUsd: number) {
  if (!(amountUsd > 0) || !Number.isFinite(amountUsd)) return 0;
  return Math.round(amountUsd * PAYOUT.tips.keep * 100) / 100;
}
