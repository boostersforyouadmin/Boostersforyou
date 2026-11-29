/** Change these numbers in one place. Top rank needs both bars. */
export const SELLER_COMMISSION = {
  standardRate: 0.05,
  topRankedRate: 0.03,
  topRankedMinSales: 100,
  topRankedMinPositive: 0.98,
} as const;

export const AUTO_RELEASE_HOURS = 24;

export function commissionRate(completedSales: number, positiveRate: number) {
  const top =
    completedSales >= SELLER_COMMISSION.topRankedMinSales &&
    positiveRate >= SELLER_COMMISSION.topRankedMinPositive;
  return top ? SELLER_COMMISSION.topRankedRate : SELLER_COMMISSION.standardRate;
}

export function isTopRanked(completedSales: number, positiveRate: number) {
  return commissionRate(completedSales, positiveRate) === SELLER_COMMISSION.topRankedRate;
}
