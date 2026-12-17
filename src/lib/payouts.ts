import { PAYOUT } from "@/lib/marketplace-config";

const DAY = 24 * 60 * 60 * 1000;

export type CompletedEarning = {
  netUsd: number;
  completedAt: string;
  /** When set, the amount stays pending until this time. Account sales use the 7-day hold. */
  availableAt?: string;
};

export type PayoutBalance = {
  pendingUsd: number;
  availableUsd: number;
  completedOrders: number;
  accountAgeDays: number;
  eligible: boolean;
  nextPayout: string;
  reason: string;
};

export function nextPayoutLabel(now = new Date()) {
  const day = now.getUTCDay();
  const add = (PAYOUT.withdraw.payoutWeekday - day + 7) % 7;
  const when = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + add));
  const date = when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return add === 0 ? `Next payout: Monday (${date})` : `Next payout: Monday, ${date}`;
}

export function payoutBalance(input: {
  completed: CompletedEarning[];
  joinedAt: string | null;
  now?: Date;
}): PayoutBalance {
  const now = input.now ?? new Date();
  const completedOrders = input.completed.length;
  const joined = input.joinedAt ? Date.parse(input.joinedAt) : Number.NaN;
  const accountAgeDays = Number.isFinite(joined) ? Math.max(0, Math.floor((now.getTime() - joined) / DAY)) : 0;
  let pendingUsd = 0;
  let availableUsd = 0;
  for (const earning of input.completed) {
    const readyAt = Date.parse(earning.availableAt ?? earning.completedAt);
    if (Number.isFinite(readyAt) && now.getTime() < readyAt) pendingUsd += earning.netUsd;
    else availableUsd += earning.netUsd;
  }
  return {
    pendingUsd: roundMoney(pendingUsd),
    availableUsd: roundMoney(availableUsd),
    completedOrders,
    accountAgeDays,
    eligible: true,
    nextPayout: "Paid through Stripe after the hold",
    reason:
      "Boosting, currency, and coaching are released when the buyer confirms, or 24 hours after delivery. Account sales stay pending for 7 days after the buyer confirms. Stripe sends the payout once that hold ends.",
  };
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}
