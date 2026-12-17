/** Change payout numbers here. Every seller-facing screen and the payout math read this file. */

/** One fee for boosting, coaching, accounts, and currency. */
const sellerFee = {
  keep: 0.92,
  topKeep: 0.96,
  topMinSales: 100,
  topMinPositive: 0.9,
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

/** Buyer payment hold before an unconfirmed boosting, currency, or coaching order releases. */
export const AUTO_RELEASE_HOURS = 24;

/** Account sales stay pending this many days after the buyer confirms delivery. */
export const ACCOUNT_PAYOUT_HOLD_DAYS = 7;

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

export const BUYER_FEES = {
  /** Added to every order. Not refunded once the order is verified. */
  handling: {
    rate: 0.02,
    minimumUsd: 0.5,
    note: "Not refunded once the order is verified.",
  },
  /**
   * Methods Stripe Checkout can take. Fixed amounts are USD.
   * Fees apply to the order subtotal only, never to a tip.
   */
  payments: {
    card: { id: "card", label: "Card (Visa/Mastercard)", rate: 0.0399, fixedUsd: 0 },
    amex: { id: "amex", label: "Amex", rate: 0.0349, fixedUsd: 0.3 },
    apple_pay: { id: "apple_pay", label: "Apple Pay", rate: 0.0449, fixedUsd: 0.1 },
    google_pay: { id: "google_pay", label: "Google Pay", rate: 0.0449, fixedUsd: 0.1 },
  },
} as const;

export type BuyerPaymentMethod = keyof typeof BUYER_FEES.payments;

export function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function handlingFeeUsd(subtotalUsd: number) {
  const percent = roundMoney(Math.max(0, subtotalUsd) * BUYER_FEES.handling.rate);
  return Math.max(percent, BUYER_FEES.handling.minimumUsd);
}

export function paymentFeeUsd(method: BuyerPaymentMethod, subtotalUsd: number) {
  const spec = BUYER_FEES.payments[method];
  return roundMoney(Math.max(0, subtotalUsd) * spec.rate + spec.fixedUsd);
}

export type CheckoutQuote = {
  subtotalUsd: number;
  handlingFeeUsd: number;
  paymentFeeUsd: number;
  tipUsd: number;
  totalUsd: number;
};

/** Buyer total. Tips are added after fees. Seller earnings use the subtotal only. */
export function checkoutQuote(subtotalUsd: number, method: BuyerPaymentMethod, tipUsd = 0): CheckoutQuote {
  const subtotal = roundMoney(Math.max(0, subtotalUsd));
  const handlingFee = handlingFeeUsd(subtotal);
  const paymentFee = paymentFeeUsd(method, subtotal);
  const tip = tipPayout(tipUsd);
  return {
    subtotalUsd: subtotal,
    handlingFeeUsd: handlingFee,
    paymentFeeUsd: paymentFee,
    tipUsd: tip,
    totalUsd: roundMoney(subtotal + handlingFee + paymentFee + tip),
  };
}

export function checkoutTotalUsd(subtotalUsd: number, method: BuyerPaymentMethod, tipUsd = 0) {
  return checkoutQuote(subtotalUsd, method, tipUsd).totalUsd;
}

/** What the seller receives: their share of the subtotal, plus the whole tip. */
export function sellerTransferUsd(subtotalUsd: number, tipUsd: number, completedSales: number, positiveRate: number) {
  const subtotal = roundMoney(Math.max(0, subtotalUsd));
  const keep = 1 - commissionRate(completedSales, positiveRate);
  return roundMoney(roundMoney(subtotal * keep) + tipPayout(tipUsd));
}

export function usdToCents(amountUsd: number) {
  return Math.round(roundMoney(amountUsd) * 100);
}

/** Line items whose cents add up to the quote total, so Stripe charges the amount shown. */
export function quoteLineItems(quote: CheckoutQuote) {
  const rows = [
    { name: "Subtotal", amountUsd: quote.subtotalUsd },
    { name: "Order handling fee", amountUsd: quote.handlingFeeUsd },
    { name: "Payment fee", amountUsd: quote.paymentFeeUsd },
    { name: "Tip", amountUsd: quote.tipUsd },
  ].filter((row) => row.amountUsd > 0);
  const cents = rows.map((row) => usdToCents(row.amountUsd));
  const drift = usdToCents(quote.totalUsd) - cents.reduce((sum, value) => sum + value, 0);
  if (cents.length > 0 && drift !== 0) cents[cents.length - 1] += drift;
  return rows.map((row, index) => ({ name: row.name, amountCents: cents[index] }));
}

/** In-game currency stays off until Stripe accepts it. Set CURRENCY_PAYMENTS_ENABLED=true to turn it on. */
export function currencyPaymentsEnabled() {
  return process.env.CURRENCY_PAYMENTS_ENABLED === "true";
}

/** Account checkout is on unless ACCOUNTS_PAYMENTS_ENABLED is exactly "false". */
export function accountsPaymentsEnabled() {
  return process.env.ACCOUNTS_PAYMENTS_ENABLED !== "false";
}

/** After verification, a refund returns the subtotal and the payment fee. The handling fee stays with the site. */
export function refundableUsd(subtotalUsd: number, method: BuyerPaymentMethod) {
  return roundMoney(Math.max(0, subtotalUsd) + paymentFeeUsd(method, subtotalUsd));
}

/** How recently a signed-in seller must have been seen to count as online or away. */
export const PRESENCE = {
  onlineWithinMs: 5 * 60 * 1000,
  awayWithinMs: 30 * 60 * 1000,
  /** Client heartbeat interval. The server also refuses writes more often than this. */
  heartbeatMs: 60 * 1000,
} as const;

export type PresenceStatus = "online" | "away" | "offline";

export function describePresence(lastSeenAt: string | null, now = Date.now()): { status: PresenceStatus; lastSeenLabel: string | null } {
  if (!lastSeenAt) return { status: "offline", lastSeenLabel: null };
  const seen = Date.parse(lastSeenAt);
  if (!Number.isFinite(seen)) return { status: "offline", lastSeenLabel: null };
  const age = now - seen;
  if (age < 0) return { status: "offline", lastSeenLabel: null };
  if (age <= PRESENCE.onlineWithinMs) return { status: "online", lastSeenLabel: null };
  if (age <= PRESENCE.awayWithinMs) return { status: "away", lastSeenLabel: null };
  return { status: "offline", lastSeenLabel: formatLastSeen(age) };
}

function formatLastSeen(ageMs: number) {
  const minutes = Math.max(1, Math.floor(ageMs / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/** A tip is paid in full. Zero or a bad amount stays zero. */
export function tipPayout(amountUsd: number) {
  if (!(amountUsd > 0) || !Number.isFinite(amountUsd)) return 0;
  return Math.round(amountUsd * PAYOUT.tips.keep * 100) / 100;
}
