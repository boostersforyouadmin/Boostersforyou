import { PAYOUT, keepPercent } from "@/lib/marketplace-config";
import { nextPayoutLabel, type PayoutBalance } from "@/lib/payouts";

import { Price } from "@/components/price";

export function PayoutModels() {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4 text-sm leading-6 text-[#c5ced6]">
      <h2 className="text-lg font-extrabold text-white">Payouts</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>Boosting: the site sets the price. You earn {keepPercent(PAYOUT.boosting.keep)}%, or {keepPercent(PAYOUT.boosting.topKeep)}% after {PAYOUT.boosting.topMinOrders} completed orders and a {keepPercent(PAYOUT.boosting.topMinPositive)}% rating.</li>
        <li>Coaching: you set the hourly rate and keep {keepPercent(PAYOUT.coaching.keep)}%.</li>
        <li>Accounts and currency: you set the price and keep {keepPercent(PAYOUT.currency.keep)}%, or {keepPercent(PAYOUT.currency.topKeep)}% after {PAYOUT.currency.topMinSales} sales and a {keepPercent(PAYOUT.currency.topMinPositive)}% rating.</li>
        <li>Tips: you keep {keepPercent(PAYOUT.tips.keep)}%. No fee is taken.</li>
      </ul>
      <p className="mt-2">Withdrawals open after {PAYOUT.withdraw.minCompletedOrders} completed orders and {PAYOUT.withdraw.minAccountAgeDays} days on the account. Each order clears {PAYOUT.withdraw.clearingDays} days after completion. {nextPayoutLabel()} Paying out waits until Stripe is connected.</p>
    </section>
  );
}

export function PayoutPanel({
  kind,
  balance,
  top,
}: {
  kind: "boosting" | "coaching" | "currency";
  balance?: PayoutBalance | null;
  top?: boolean;
}) {
  const share =
    kind === "boosting"
      ? `You earn ${keepPercent(top ? PAYOUT.boosting.topKeep : PAYOUT.boosting.keep)}% of the customer price${top ? " (top booster)" : ""}. Top boosters, ${PAYOUT.boosting.topMinOrders}+ completed orders and a ${keepPercent(PAYOUT.boosting.topMinPositive)}%+ rating, earn ${keepPercent(PAYOUT.boosting.topKeep)}%.`
      : kind === "coaching"
        ? `You set the hourly rate and keep ${keepPercent(PAYOUT.coaching.keep)}%. The site fee is ${100 - keepPercent(PAYOUT.coaching.keep)}%.`
        : `You set the price and keep ${keepPercent(top ? PAYOUT.currency.topKeep : PAYOUT.currency.keep)}%${top ? " (top seller)" : ""}. Top sellers, ${PAYOUT.currency.topMinSales}+ sales and a ${keepPercent(PAYOUT.currency.topMinPositive)}%+ rating, keep ${keepPercent(PAYOUT.currency.topKeep)}%. Account sales use the same shares.`;

  return (
    <section className="mt-4 rounded-2xl border border-white/10 bg-[#171a21] p-4 text-sm leading-6 text-[#c5ced6]">
      <h2 className="text-lg font-extrabold text-white">Your payout</h2>
      <p className="mt-2">{share} Tips are yours in full, with no fee, and they clear on the same schedule. Buyers do not see these shares.</p>
      <p className="mt-2">
        Withdrawals open after {PAYOUT.withdraw.minCompletedOrders} completed orders and {PAYOUT.withdraw.minAccountAgeDays} days on the account. Each order clears {PAYOUT.withdraw.clearingDays} days after completion. Payouts then run weekly.
      </p>
      {balance ? (
        <>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 px-3 py-3">
              <p className="text-xs text-[#8b98a5]">Pending</p>
              <p className="text-2xl font-extrabold text-white"><Price usd={balance.pendingUsd} /></p>
            </div>
            <div className="rounded-xl border border-white/10 px-3 py-3">
              <p className="text-xs text-[#8b98a5]">Available</p>
              <p className="text-2xl font-extrabold text-white"><Price usd={balance.availableUsd} /></p>
            </div>
          </div>
          <p className="mt-3 text-white">{balance.nextPayout}</p>
          <p className="mt-1">{balance.reason}</p>
        </>
      ) : null}
      <p className="mt-2 text-xs text-[#8b98a5]">Balances are recorded here. Paying them out waits until Stripe is connected.</p>
    </section>
  );
}
