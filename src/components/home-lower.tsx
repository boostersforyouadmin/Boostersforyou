"use client";

import Link from "next/link";
import { useState } from "react";

import { EbayReviewList } from "@/components/ebay-reviews";
import { TrustpilotWidget } from "@/components/trustpilot-widget";

const shelves = [
  { id: "boosting", label: "Boosting", href: "/games" },
  { id: "accounts", label: "Accounts", href: "/accounts" },
  { id: "currency", label: "Currency", href: "/currency" },
  { id: "coaching", label: "Coaching", href: "/coaching" },
] as const;

const faqs = [
  {
    q: "How does Buyer Protection work?",
    a: "Boostersforyou holds your payment until the seller delivers and you confirm the order. If something is wrong, you can dispute it from the order before the payout is released.",
  },
  {
    q: "How long are payout holds?",
    a: "Accounts have a 7-day buyer protection hold after you confirm delivery. Boosting, Currency, and Coaching release after you confirm, or 24 hours after the seller marks the order delivered.",
  },
  {
    q: "What fee do sellers pay?",
    a: "The seller fee is 8%. It drops to 4% after 100 or more completed sales in that category with a 90% or higher rating. Sellers keep 100% of tips.",
  },
  {
    q: "Which orders use Instant Delivery?",
    a: "Instant Delivery is available on Accounts only, and only when the seller enables it on that listing. Boosting, Currency, and Coaching are delivered by the seller.",
  },
  {
    q: "Can I message a seller before I buy?",
    a: "Yes. Open Messages and ask about availability, realm, delivery speed, or a custom run before you order. The conversation stays in the Boostersforyou inbox.",
  },
];

const payments = ["Visa", "Mastercard", "American Express", "Apple Pay", "Google Pay"];

export function HomeLower() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="bg-transparent text-[#f8fafc]">
      <section className="site-shell grid gap-3 py-4 md:grid-cols-2">
        <article className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
          <h2 className="text-xl font-extrabold text-[#f8fafc]">Start Selling on Boostersforyou</h2>
          <p className="mt-2 text-sm leading-6 text-[#c5ced6]">
            The seller fee is 8%, and it drops to 4% after 100+ completed sales in a category with a 90%+ rating. Sellers keep 100% of tips.
          </p>
          <Link href="/seller/new" className="mt-4 inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-4 text-sm font-bold text-[#ffffff]">
            Start selling
          </Link>
        </article>
        <article className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
          <h2 className="text-xl font-extrabold text-[#f8fafc]">Talk to Sellers Before You Buy</h2>
          <p className="mt-2 text-sm leading-6 text-[#c5ced6]">
            Use built-in buyer–seller messaging to ask about availability, realm, delivery speed, or custom runs before you order.
          </p>
          <Link href="/messages" className="mt-4 inline-flex h-11 items-center rounded-xl border border-[#c4b5fd] px-4 text-sm font-bold text-[#c4b5fd]">
            Open messages
          </Link>
        </article>
      </section>

      <section className="site-shell py-4">
        <div className="rounded-[20px] border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
          <h2 className="text-2xl font-extrabold text-[#f8fafc]">Trade Securely with Buyer Protection</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <TrustCard title="Held Until Delivery" body="Your payment is held safely by Boostersforyou until the seller delivers and you confirm your order." />
            <TrustCard title="Fair Payout Holds" body="7-day buyer protection hold on Accounts, and 24-hour or buyer-confirmed release on Boosting, Currency, and Coaching." />
            <TrustCard title="Native Buyer–Seller Chat" body="Every conversation stays inside Boostersforyou's built-in inbox for clear order tracking and dispute protection." />
          </div>
        </div>
      </section>

      <section className="site-shell py-6" aria-labelledby="ebay-reviews-heading">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Verified buyer reviews</p>
            <h2 id="ebay-reviews-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-[#f8fafc]">
              What our clients say
            </h2>
          </div>
          <div className="flex flex-col items-start md:items-end">
            <TrustpilotWidget />
            <a href="https://www.trustpilot.com/review/boostersforyou.com" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-bold text-[#c4b5fd]">
              Review us on Trustpilot
            </a>
          </div>
        </div>
        <div className="mt-5">
          <EbayReviewList featuredOnly />
        </div>
      </section>

      <section className="site-shell py-4">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-4 py-3">
          <p className="text-sm font-semibold text-[#c5ced6]">Secure checkout with</p>
          {payments.map((method) => (
            <span key={method} className="rounded-md border border-white/10 px-2 py-1 text-xs font-bold tracking-wide text-[#f8fafc] uppercase">
              {method}
            </span>
          ))}
          <span className="rounded-md border border-[#c4b5fd]/40 px-2 py-1 text-xs font-bold text-[#c4b5fd]">Buyer-protected orders</span>
        </div>
      </section>

      <section className="site-shell grid gap-4 py-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
          <h2 className="text-xl font-extrabold text-[#f8fafc]">About Boostersforyou</h2>
          <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
            Boostersforyou is a marketplace for game boosting, accounts, currency, and coaching. Buyers compare seller listings, pay with Buyer Protection, and confirm delivery before the seller is paid.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {shelves.map((shelf) => (
              <Link key={shelf.id} href={shelf.href} className="rounded-full border border-white/10 px-3 py-1 text-xs font-bold text-[#c4b5fd]">
                {shelf.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
          <h2 className="text-xl font-extrabold text-[#f8fafc]">FAQ</h2>
          <div className="mt-3 divide-y divide-white/10">
            {faqs.map((item, index) => {
              const open = openFaq === index;
              return (
                <div key={item.q}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? -1 : index)} className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-bold text-[#f8fafc]">
                    {item.q}
                    <span className="text-[#c4b5fd]" aria-hidden="true">
                      {open ? "−" : "+"}
                    </span>
                  </button>
                  {open ? <p className="pb-3 text-sm leading-6 text-[#c5ced6]">{item.a}</p> : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

function TrustCard({ title, body }: { title: string; body: string }) {
  return (
    <article className="rounded-xl border border-white/10 bg-[#0b0d14]/70 p-4">
      <h3 className="text-sm font-extrabold text-[#f8fafc]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{body}</p>
    </article>
  );
}
