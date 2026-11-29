/**
 * Manual mode records a hold. It does not charge a card.
 * Stripe Connect can replace holdPayment and releasePayment later.
 * Those functions will read STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
 * and STRIPE_WEBHOOK_SECRET. Leaving them unset keeps this test mode.
 */
export const PAYMENT_MODE = "manual" as const;

export type HeldPayment = {
  mode: typeof PAYMENT_MODE;
  state: "held" | "released";
  amountUsd: number;
  label: "Test mode. No card was charged.";
};

export function holdPayment(amountUsd: number): HeldPayment {
  return {
    mode: PAYMENT_MODE,
    state: "held",
    amountUsd,
    label: "Test mode. No card was charged.",
  };
}

export function releasePayment(payment: HeldPayment): HeldPayment {
  return { ...payment, state: "released" };
}
