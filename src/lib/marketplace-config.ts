/** Change payout numbers here. Every seller-facing screen and the payout math read this file. */

/** One fee for boosting, coaching, accounts, and currency. */
const sellerFee = {
  keep: 0.92,
  topKeep: 0.96,
  topMinSales: 100,
  topMinPositive: 0.98,
} as const;

export const PAYOUT = {
  seller: sellerFee,
  boosting: {
    keep: sellerFee.keep,
    topKeep: sellerFee.topKeep,
    topMinOrders: sellerFee.topMinSales,
    topMinPositive: sellerFee.topMinPositive,
  },
  coaching: sellerFee,
  currency: sellerFee,
  accounts: sellerFee,
  /** Sellers keep every tip. The site does not take a cut. */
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

/** Site fee on a completed order. Top sellers pay the lower fee. Posting a listing has no fee. */
export const SELLER_COMMISSION = {
  standardRate: feeFromKeep(PAYOUT.seller.keep),
  topRankedRate: feeFromKeep(PAYOUT.seller.topKeep),
  topRankedMinSales: PAYOUT.seller.topMinSales,
  topRankedMinPositive: PAYOUT.seller.topMinPositive,
} as const;

/** Buyer payment hold before an unconfirmed order releases. Separate from seller clearing. */
export const AUTO_RELEASE_HOURS = 24;

/** Standard site fee, before a seller reaches the top rate. */
export const COACHING_FEE_RATE = SELLER_COMMISSION.standardRate;

export function keepPercent(rate: number) {
  return Math.round(rate * 100);
}

export function feePercent(keep: number) {
  return 100 - keepPercent(keep);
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

export function currencyKeep(completedSales: number, positiveRate: number) {
  return isTopRanked(completedSales, positiveRate) ? PAYOUT.seller.topKeep : PAYOUT.seller.keep;
}

export function boostingKeep(completedOrders: number, positiveRate: number) {
  return currencyKeep(completedOrders, positiveRate);
}

/** A tip is paid in full. Zero or a bad amount stays zero. */
export function tipPayout(amountUsd: number) {
  if (!(amountUsd > 0) || !Number.isFinite(amountUsd)) return 0;
  return Math.round(amountUsd * PAYOUT.tips.keep * 100) / 100;
}
