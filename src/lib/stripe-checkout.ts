import { priceCartItems } from "@/lib/cart-price";
import type { CartPriceRef } from "@/lib/cart-ref";
import {
  accountsPaymentsEnabled,
  BUYER_FEES,
  type BuyerPaymentMethod,
  checkoutQuote,
  currencyPaymentsEnabled,
  quoteLineItems,
} from "@/lib/marketplace-config";
import {
  attachStripeSession,
  createPlatformCharge,
  listDuePayouts,
  markStripeRefunded,
  orderForRefund,
  placeAccountOrder,
  placeBoostOrder,
  placeCoachingOrder,
  placeCurrencyOrder,
  recordStripeTransfer,
  stampPendingPayment,
  withStore,
} from "@/lib/marketplace-store";
import { readSellerConnect, recordPayoutEvent, saveSellerConnect, sellerCanReceiveOrders } from "@/lib/seller-connect";
import { paymentsConfigured, siteOrigin, stripe, stripeModeMismatch } from "@/lib/stripe";

export type CheckoutKind = "boosting" | "coaching" | "currency" | "accounts";

function methodOf(value: unknown): BuyerPaymentMethod {
  if (value === "amex" || value === "apple_pay" || value === "google_pay" || value === "card") return value;
  return "card";
}

export { methodOf };

async function sellerEmailFor(kind: CheckoutKind, listingId: string) {
  return withStore((store) => {
    if (kind === "currency") return store.listings.find((item) => item.id === listingId)?.sellerEmail ?? null;
    if (kind === "coaching") return (store.coachingListings ?? []).find((item) => item.id === listingId)?.sellerEmail ?? null;
    if (kind === "accounts") return (store.accountListings ?? []).find((item) => item.id === listingId)?.sellerEmail ?? null;
    return (store.boostListings ?? []).find((item) => item.id === listingId)?.sellerEmail ?? null;
  });
}

function stripeFailure(error: unknown) {
  return error instanceof Error && error.message ? error.message : "Stripe could not complete that request.";
}

function paymentsBlock() {
  return stripeModeMismatch() ?? (paymentsConfigured() ? null : "Payments coming soon");
}

function categoryGate(kind: CheckoutKind) {
  const blocked = paymentsBlock();
  if (blocked) return blocked;
  if (kind === "currency" && !currencyPaymentsEnabled()) return "Checkout coming soon";
  if (kind === "accounts" && !accountsPaymentsEnabled()) return "Checkout coming soon";
  return null;
}

async function openSession(input: { saleId: string; orderId: string; kind: string; quote: ReturnType<typeof checkoutQuote>; email: string }) {
  const origin = siteOrigin();
  try {
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: input.email,
    line_items: quoteLineItems(input.quote).map((line) => ({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: line.amountCents,
        product_data: { name: line.name },
      },
    })),
    success_url: `${origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout?canceled=1`,
    metadata: { orderId: input.orderId, saleId: input.saleId, kind: input.kind },
    payment_intent_data: {
      transfer_group: input.orderId,
      metadata: { orderId: input.orderId, saleId: input.saleId, kind: input.kind },
    },
  });
  if (!session.url) return { ok: false as const, error: "Stripe did not return a checkout link." };
  await attachStripeSession(input.saleId, session.id);
  return { ok: true as const, url: session.url };
  } catch (error) {
    return { ok: false as const, error: stripeFailure(error) };
  }
}

export async function startListingCheckout(input: {
  kind: CheckoutKind;
  buyerEmail: string;
  buyerName: string;
  listingId: string;
  amount?: number;
  tipUsd?: number;
  method?: unknown;
  raidRunId?: string;
  currentRank?: string;
  desiredRank?: string;
  currentRp?: number;
  desiredRp?: number;
  rankMode?: "rank" | "rp";
  optionId?: string;
  quantity?: number;
  preferredTime?: string;
  answers?: Record<string, string>;
}) {
  const blocked = categoryGate(input.kind);
  if (blocked) return { ok: false as const, error: blocked };
  const sellerEmail = await sellerEmailFor(input.kind, input.listingId);
  if (!sellerEmail) return { ok: false as const, error: "That offer is not available." };
  if (!sellerCanReceiveOrders(await readSellerConnect(sellerEmail))) {
    return { ok: false as const, error: "This seller can't take orders until payouts are set up." };
  }
  const method = methodOf(input.method);
  const placed =
    input.kind === "currency"
      ? await placeCurrencyOrder({ buyerEmail: input.buyerEmail, buyerName: input.buyerName, listingId: input.listingId, amount: input.amount ?? 0, tipUsd: input.tipUsd })
      : input.kind === "coaching"
        ? await placeCoachingOrder({ buyerEmail: input.buyerEmail, buyerName: input.buyerName, listingId: input.listingId, tipUsd: input.tipUsd, optionId: input.optionId, quantity: input.quantity, preferredTime: input.preferredTime, answers: input.answers })
        : input.kind === "accounts"
          ? await placeAccountOrder({ buyerEmail: input.buyerEmail, buyerName: input.buyerName, listingId: input.listingId, tipUsd: input.tipUsd })
          : await placeBoostOrder({ buyerEmail: input.buyerEmail, buyerName: input.buyerName, listingId: input.listingId, tipUsd: input.tipUsd, raidRunId: input.raidRunId, slots: input.amount, currentRank: input.currentRank, desiredRank: input.desiredRank, currentRp: input.currentRp, desiredRp: input.desiredRp, rankMode: input.rankMode });
  if (!placed.ok) return placed;
  const order = placed.order;
  const quote = checkoutQuote(order.totalUsd, method, order.tipUsd ?? 0);
  await stampPendingPayment(order.id, quote, method);
  return openSession({ saleId: order.id, orderId: order.orderId, kind: input.kind, quote, email: input.buyerEmail });
}

function boundedTip(value: number | undefined) {
  if (value == null || value === 0) return 0;
  if (!Number.isFinite(value) || value < 0 || value > 500) return null;
  return Math.round(value * 100) / 100;
}

export async function quoteCartCheckout(input: { items: CartPriceRef[]; tipUsd?: number; method?: unknown }) {
  const priced = await priceCartItems(input.items);
  if (!priced.ok) return priced;
  const tipUsd = boundedTip(input.tipUsd);
  if (tipUsd == null) return { ok: false as const, error: "Enter a tip up to $500, or leave it blank." };
  const quote = checkoutQuote(priced.subtotalUsd, methodOf(input.method), tipUsd);
  return { ok: true as const, quote, lines: priced.lines };
}

export async function startCartCheckout(input: { buyerEmail: string; buyerName: string; items: CartPriceRef[]; tipUsd?: number; method?: unknown }) {
  const blocked = paymentsBlock();
  if (blocked) return { ok: false as const, error: blocked };
  const quoted = await quoteCartCheckout(input);
  if (!quoted.ok) return quoted;
  const method = methodOf(input.method);
  const created = await createPlatformCharge({
    buyerEmail: input.buyerEmail,
    buyerName: input.buyerName,
    summary: quoted.lines.map((line) => line.label).join(", "),
    subtotalUsd: quoted.quote.subtotalUsd,
    tipUsd: quoted.quote.tipUsd,
    method,
  });
  const order = created.order;
  return openSession({ saleId: order.id, orderId: order.orderId, kind: "cart", quote: quoted.quote, email: input.buyerEmail });
}

export async function startConnectOnboarding(email: string) {
  const blocked = paymentsBlock();
  if (blocked) return { ok: false as const, error: blocked };
  try {
    const existing = await readSellerConnect(email);
    let accountId = existing?.stripeAccountId ?? null;
    if (!accountId) {
      const account = await stripe().accounts.create({
        type: "express",
        email,
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      });
      accountId = account.id;
      await saveSellerConnect({ email, stripeAccountId: accountId, chargesEnabled: false, payoutsEnabled: false, detailsSubmitted: false });
    }
    const origin = siteOrigin();
    const link = await stripe().accountLinks.create({
      account: accountId,
      refresh_url: `${origin}/seller/payouts/refresh`,
      return_url: `${origin}/seller/payouts/return`,
      type: "account_onboarding",
    });
    return { ok: true as const, url: link.url };
  } catch (error) {
    return { ok: false as const, error: stripeFailure(error) };
  }
}

export async function syncConnectAccount(email: string) {
  const row = await readSellerConnect(email);
  if (!row?.stripeAccountId || !paymentsConfigured()) return row;
  try {
    const account = await stripe().accounts.retrieve(row.stripeAccountId);
    return await saveSellerConnect({
      email,
      stripeAccountId: account.id,
      chargesEnabled: Boolean(account.charges_enabled),
      payoutsEnabled: Boolean(account.payouts_enabled),
      detailsSubmitted: Boolean(account.details_submitted),
    });
  } catch (error) {
    console.error(stripeFailure(error));
    return row;
  }
}

export async function processDuePayouts() {
  if (!paymentsConfigured()) return;
  let due: Awaited<ReturnType<typeof listDuePayouts>> = [];
  try {
    due = await listDuePayouts();
  } catch (error) {
    console.error(stripeFailure(error));
    return;
  }
  for (const item of due) {
    try {
      const connect = await readSellerConnect(item.sellerEmail);
      if (!sellerCanReceiveOrders(connect) || !connect?.stripeAccountId) continue;
      const amount = Math.round(item.amountUsd * 100);
      if (amount < 1) continue;
      const transfer = await stripe().transfers.create(
        {
          amount,
          currency: "usd",
          destination: connect.stripeAccountId,
          transfer_group: item.orderId,
          ...(item.chargeId ? { source_transaction: item.chargeId } : {}),
        },
        { idempotencyKey: `transfer_${item.id}` },
      );
      await recordStripeTransfer(item.id, transfer.id);
      await recordPayoutEvent({
        id: transfer.id,
        sellerEmail: item.sellerEmail,
        orderId: item.orderId,
        kind: "sale",
        amountUsd: item.amountUsd,
        stripeTransferId: transfer.id,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error(stripeFailure(error));
    }
  }
}

export async function expressDashboardLink(email: string) {
  const blocked = paymentsBlock();
  if (blocked) return { ok: false as const, error: blocked };
  const row = await readSellerConnect(email);
  if (!row?.stripeAccountId || !row.detailsSubmitted) return { ok: false as const, error: "Finish payout setup before opening the Stripe dashboard." };
  try {
    const link = await stripe().accounts.createLoginLink(row.stripeAccountId);
    return { ok: true as const, url: link.url };
  } catch (error) {
    return { ok: false as const, error: stripeFailure(error) };
  }
}

export async function refundUntransferredOrder(id: string) {
  const blocked = paymentsBlock();
  if (blocked) return { ok: false as const, error: blocked };
  const found = await orderForRefund(id);
  if (!found.ok) return found;
  try {
    await stripe().refunds.create({ payment_intent: found.paymentIntentId }, { idempotencyKey: `refund_${found.orderId}` });
    await markStripeRefunded(found.paymentIntentId);
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: stripeFailure(error) };
  }
}

export function paymentConfig() {
  return {
    payments: paymentsConfigured(),
    currency: currencyPaymentsEnabled(),
    accounts: accountsPaymentsEnabled(),
    methods: Object.values(BUYER_FEES.payments).map((item) => ({ id: item.id, label: item.label })),
  };
}
