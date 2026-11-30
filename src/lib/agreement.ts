import { PAYOUT, keepPercent } from "@/lib/marketplace-config";

export const AGREEMENT_VERSION = "v1";

export type AgreementSection = {
  heading: string;
  paragraphs: string[];
};

export function agreementSections(): AgreementSection[] {
  const boost = keepPercent(PAYOUT.boosting.keep);
  const boostTop = keepPercent(PAYOUT.boosting.topKeep);
  const coach = keepPercent(PAYOUT.coaching.keep);
  const seller = keepPercent(PAYOUT.currency.keep);
  const sellerTop = keepPercent(PAYOUT.currency.topKeep);
  const orders = PAYOUT.withdraw.minCompletedOrders;
  const age = PAYOUT.withdraw.minAccountAgeDays;
  const clear = PAYOUT.withdraw.clearingDays;
  return [
    {
      heading: "1. Independent contractor",
      paragraphs: [
        "You work with Boostersforyou as an independent contractor, not as an employee, partner, or agent. You set your own schedule, tools, and tax affairs. You are responsible for your own income tax, social charges, and any registration your country requires.",
        "Nothing in this agreement creates an employment relationship or a right to benefits, equipment, or a minimum number of orders.",
      ],
    },
    {
      heading: "2. Payout shares",
      paragraphs: [
        `Boosting uses a desk model. The site sets the customer price. You earn ${boost}% of that price. After ${PAYOUT.boosting.topMinOrders} completed orders and a ${keepPercent(PAYOUT.boosting.topMinPositive)}%+ completion rating, you earn ${boostTop}%.`,
        `Coaching: you set your hourly rate and keep ${coach}%. The site fee is ${100 - coach}%.`,
        `Accounts and currency: you set the price and keep ${seller}%. After ${PAYOUT.currency.topMinSales} completed sales and a ${keepPercent(PAYOUT.currency.topMinPositive)}%+ rating, you keep ${sellerTop}%. Buyers never see these shares.`,
        `Tips are yours in full. The site takes no fee on a tip, whether you boost, coach, or sell. A tip follows the same clearing rules as the order it belongs to.`,
      ],
    },
    {
      heading: "3. When you can be paid",
      paragraphs: [
        `A balance becomes withdrawable only after you have at least ${orders} completed orders and your account is at least ${age} days old.`,
        "After that, payouts run weekly, on Monday.",
        `Each order's funds clear ${clear} days after completion, to cover disputes and chargebacks. Until then the amount stays pending. Available balance is what has cleared and is eligible for the next Monday payout.`,
        "Moving money to a bank or card waits until Stripe is connected. Until then the desk records the balance only. No card is charged or paid out by this site today.",
      ],
    },
    {
      heading: "4. Customer data and credentials",
      paragraphs: [
        "Customer data and account credentials are confidential. Use them only to finish the order you accepted on this site.",
        "Never change a customer's password, email, or recovery options. Do not use cheats, bots, or other third-party software. Do not contact a customer off the site, and do not take the same order outside the site.",
      ],
    },
    {
      heading: "5. Quality, deadlines, refunds",
      paragraphs: [
        "Finish accepted work to the order description and the deadline you were given. If you cannot finish, stop and tell the desk before the deadline.",
        "Refunds and chargebacks are deducted from your pending balance. If the pending balance does not cover them, later earnings are reduced until it is repaid.",
      ],
    },
    {
      heading: "6. Game publisher rules",
      paragraphs: [
        "Boosting, account trading, and sharing logins may breach a game publisher's terms. You accept that risk. The site does not promise that a publisher will allow the work.",
      ],
    },
    {
      heading: "7. Prohibited conduct",
      paragraphs: [
        "Fraud, stolen accounts, chargeback abuse, harassment, and sharing another worker's or a customer's data are prohibited.",
        "The site may suspend your access and forfeit pending earnings if you breach this agreement or the work is fraudulent.",
      ],
    },
    {
      heading: "8. Termination",
      paragraphs: [
        "Either party may stop new work at any time. Orders you already claimed still follow this agreement, including the clearing period. Sections on confidentiality, refunds, and forfeiture survive termination.",
      ],
    },
    {
      heading: "9. Updates",
      paragraphs: [
        "The site may update this agreement. The next time you sign in to a desk after a new version, you will be asked to accept it before taking new work. The version you signed is stored with your application.",
      ],
    },
  ];
}
