import { PAYOUT, feePercent, keepPercent } from "@/lib/marketplace-config";
import { nextPayoutLabel, type PayoutBalance } from "@/lib/payouts";

import { Price } from "@/components/price";

const keep = keepPercent(PAYOUT.seller.keep);
const topKeep = keepPercent(PAYOUT.seller.topKeep);
const fee = feePercent(PAYOUT.seller.keep);
const topFee = feePercent(PAYOUT.seller.topKeep);
const sales = PAYOUT.seller.topMinSales;
const rating = keepPercent(PAYOUT.seller.topMinPositive);

export function PayoutModels() {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#171a21] p-4 text-sm leading-6 text-[#c5ced6]">
      <h2 className="text-lg font-extrabold text-white">Payouts</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>You set your own price for boosting, coaching, accounts, and currency.</li>
        <li>The site fee is {fee}% per completed order, so you keep {keep}%.</li>
        <li>After {sales} completed sales in a category and a {rating}%+ rating, the fee drops to {topFee}%, so you keep {topKeep}%.</li>
        <li>Tips: you keep {keepPercent(PAYOUT.tips.keep)}%.</li>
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
  const share = top
    ? `You set your own price. You keep ${topKeep}% (top seller). The site fee is ${topFee}%. After ${sales} completed sales in a category and a ${rating}%+ rating, the fee drops from ${fee}% to ${topFee}%.`
    : `You set your own price. The site fee is ${fee}% per completed order, so you keep ${keep}%. After ${sales} completed sales in a category and a ${rating}%+ rating, the fee drops to ${topFee}%, so you keep ${topKeep}%.`;

  return (
    <section data-kind={kind} className="mt-4 rounded-2xl border border-white/10 bg-[#171a21] p-4 text-sm leading-6 text-[#c5ced6]">
      <h2 className="text-lg font-extrabold text-white">Your payout</h2>
      <p className="mt-2">{share} Boosting, coaching, accounts, and currency use this same fee. Tips are yours in full. Buyers do not see these shares.</p>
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
