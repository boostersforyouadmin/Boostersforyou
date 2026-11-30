import { PAYOUT } from "@/lib/marketplace-config";

const DAY = 24 * 60 * 60 * 1000;

export type CompletedEarning = {
  netUsd: number;
  completedAt: string;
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
  const oldEnough = accountAgeDays >= PAYOUT.withdraw.minAccountAgeDays;
  const enoughOrders = completedOrders >= PAYOUT.withdraw.minCompletedOrders;
  const eligible = oldEnough && enoughOrders;
  let pendingUsd = 0;
  let clearedUsd = 0;
  for (const earning of input.completed) {
    const done = Date.parse(earning.completedAt);
    const cleared = Number.isFinite(done) && now.getTime() >= done + PAYOUT.withdraw.clearingDays * DAY;
    if (cleared) clearedUsd += earning.netUsd;
    else pendingUsd += earning.netUsd;
  }
  const availableUsd = eligible ? roundMoney(clearedUsd) : 0;
  if (!eligible) pendingUsd += clearedUsd;
  const reason = eligible
    ? "Cleared earnings can be paid on the next Monday. Card payouts wait until Stripe is connected."
    : `Withdrawals open after ${PAYOUT.withdraw.minCompletedOrders} completed orders and ${PAYOUT.withdraw.minAccountAgeDays} days on the account. You have ${completedOrders} completed and ${accountAgeDays} day${accountAgeDays === 1 ? "" : "s"}.`;
  return {
    pendingUsd: roundMoney(pendingUsd),
    availableUsd,
    completedOrders,
    accountAgeDays,
    eligible,
    nextPayout: nextPayoutLabel(now),
    reason,
  };
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}
