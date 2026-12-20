"use client";

import { Price } from "@/components/price";
import { convertToUsd } from "@/lib/currency";
import {
  BUYER_FEES,
  type BuyerPaymentMethod,
  checkoutTotalUsd,
  handlingFeeUsd,
  paymentFeeUsd,
} from "@/lib/marketplace-config";

const methods = Object.values(BUYER_FEES.payments);

export function CheckoutFees({
  subtotalAud,
  tipAud = 0,
  method,
  onMethod,
}: {
  subtotalAud: number;
  tipAud?: number;
  method: BuyerPaymentMethod;
  onMethod: (method: BuyerPaymentMethod) => void;
}) {
  const subtotalUsd = convertToUsd(subtotalAud, "AUD");
  const tipUsd = convertToUsd(tipAud, "AUD");
  const handling = handlingFeeUsd(subtotalUsd);
  const payment = paymentFeeUsd(method, subtotalUsd);
  const total = checkoutTotalUsd(subtotalUsd, method, tipUsd);

  return (
    <div className="mt-4 space-y-3 text-sm">
      <div>
        <p className="font-semibold text-white">Payment method</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {methods.map((item) => (
            <label key={item.id} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 ${method === item.id ? "border-[#c4b5fd] bg-[rgba(255,255,255,0.06)] text-[#f8fafc]" : "border-white/10 bg-[rgba(255,255,255,0.045)] text-[#c5ced6]"}`}>
              <input type="radio" name="payment-method" checked={method === item.id} onChange={() => onMethod(item.id)} />
              {item.label}
            </label>
          ))}
        </div>
      </div>
      <div className="flex justify-between">
        <span>Subtotal</span>
        <Price usd={subtotalUsd} />
      </div>
      <div className="flex justify-between">
        <span>Order handling fee<span className="mt-0.5 block text-xs text-[#8b98a5]">{BUYER_FEES.handling.note}</span></span>
        <Price usd={handling} />
      </div>
      <div className="flex justify-between">
        <span>{BUYER_FEES.payments[method].label} fee</span>
        <Price usd={payment} />
      </div>
      {tipUsd > 0 ? (
        <div className="flex justify-between">
          <span>Tip</span>
          <Price usd={tipUsd} />
        </div>
      ) : null}
      <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-extrabold text-white">
        <span>Total</span>
        <span className="text-[#c4b5fd]"><Price usd={total} /></span>
      </div>
    </div>
  );
}
