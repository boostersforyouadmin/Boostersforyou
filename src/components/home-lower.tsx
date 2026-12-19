"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";

import { EbayReviewList } from "@/components/ebay-reviews";
import { GameCard } from "@/components/game-card";
import { TrustpilotWidget } from "@/components/trustpilot-widget";
import type { GameStat, OfferKind } from "@/lib/buyer-market";
import { gamesForCategory, type CategoryId } from "@/lib/game-schemas";

const shelves: { id: CategoryId; label: string; href: string }[] = [
  { id: "boosting", label: "Boosting", href: "/games" },
  { id: "accounts", label: "Accounts", href: "/accounts" },
  { id: "currency", label: "Currency", href: "/currency" },
  { id: "coaching", label: "Coaching", href: "/coaching" },
];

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

export function HomeLower({ stats }: { stats: Record<OfferKind, Record<string, GameStat>> | null }) {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="bg-[#0f1115] text-[#f4f7f8]">
      {shelves.map((shelf) => (
        <CategoryShelf key={shelf.id} shelf={shelf} stats={stats} />
      ))}

      <section className="mx-auto grid w-full max-w-7xl gap-3 px-4 py-4 md:grid-cols-2">
        <article className="rounded-2xl border border-white/10 bg-[#171a21] p-5">
          <h2 className="text-xl font-extrabold text-[#f4f7f8]">Start Selling on Boostersforyou</h2>
          <p className="mt-2 text-sm leading-6 text-[#c5ced6]">
            The seller fee is 8%, and it drops to 4% after 100+ completed sales in a category with a 90%+ rating. Sellers keep 100% of tips.
          </p>
          <Link href="/seller/new" className="mt-4 inline-flex h-11 items-center rounded-xl bg-[#22d3ee] px-4 text-sm font-bold text-[#041316]">
            Start selling
          </Link>
        </article>
        <article className="rounded-2xl border border-white/10 bg-[#171a21] p-5">
          <h2 className="text-xl font-extrabold text-[#f4f7f8]">Talk to Sellers Before You Buy</h2>
          <p className="mt-2 text-sm leading-6 text-[#c5ced6]">
            Use built-in buyer–seller messaging to ask about availability, realm, delivery speed, or custom runs before you order.
          </p>
          <Link href="/messages" className="mt-4 inline-flex h-11 items-center rounded-xl border border-[#22d3ee] px-4 text-sm font-bold text-[#22d3ee]">
            Open messages
          </Link>
        </article>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-4">
        <div className="rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.12),transparent_55%),#171a21] p-5">
          <h2 className="text-2xl font-extrabold text-[#f4f7f8]">Trade Securely with Buyer Protection</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <TrustCard title="Held Until Delivery" body="Your payment is held safely by Boostersforyou until the seller delivers and you confirm your order." />
            <TrustCard title="Fair Payout Holds" body="7-day buyer protection hold on Accounts, and 24-hour or buyer-confirmed release on Boosting, Currency, and Coaching." />
            <TrustCard title="Native Buyer–Seller Chat" body="Every conversation stays inside Boostersforyou's built-in inbox for clear order tracking and dispute protection." />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-6" aria-labelledby="ebay-reviews-heading">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Verified buyer reviews</p>
            <h2 id="ebay-reviews-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-[#f4f7f8]">
              What our clients say
            </h2>
          </div>
          <div className="w-full max-w-sm">
            <TrustpilotWidget />
            <a href="https://www.trustpilot.com/review/boostersforyou.com" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-bold text-[#22d3ee]">
              Review us on Trustpilot
            </a>
          </div>
        </div>
        <div className="mt-5">
          <EbayReviewList featuredOnly />
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-4">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#171a21] px-4 py-3">
          <p className="text-sm font-semibold text-[#c5ced6]">Secure checkout with</p>
          {payments.map((method) => (
            <span key={method} className="rounded-md border border-white/10 px-2 py-1 text-xs font-bold tracking-wide text-[#f4f7f8] uppercase">
              {method}
            </span>
          ))}
          <span className="rounded-md border border-[#22d3ee]/40 px-2 py-1 text-xs font-bold text-[#22d3ee]">Buyer-protected orders</span>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#171a21] p-5">
          <h2 className="text-xl font-extrabold text-[#f4f7f8]">About Boostersforyou</h2>
          <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
            Boostersforyou is a marketplace for game boosting, accounts, currency, and coaching. Buyers compare seller listings, pay with Buyer Protection, and confirm delivery before the seller is paid.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {shelves.map((shelf) => (
              <Link key={shelf.id} href={shelf.href} className="rounded-full border border-white/10 px-3 py-1 text-xs font-bold text-[#22d3ee]">
                {shelf.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#171a21] p-5">
          <h2 className="text-xl font-extrabold text-[#f4f7f8]">FAQ</h2>
          <div className="mt-3 divide-y divide-white/10">
            {faqs.map((item, index) => {
              const open = openFaq === index;
              return (
                <div key={item.q}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? -1 : index)} className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-bold text-[#f4f7f8]">
                    {item.q}
                    <span className="text-[#22d3ee]" aria-hidden="true">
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

function CategoryShelf({ shelf, stats }: { shelf: (typeof shelves)[number]; stats: Record<OfferKind, Record<string, GameStat>> | null }) {
  const scroller = useRef<HTMLDivElement>(null);
  const games = gamesForCategory(shelf.id);

  function scrollByCard(direction: number) {
    scroller.current?.scrollBy({ left: direction * 280, behavior: "smooth" });
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold text-[#f4f7f8]">
          {shelf.label} · {games.length} games
        </h2>
        <div className="flex items-center gap-2">
          <Link href={shelf.href} className="text-sm font-bold text-[#22d3ee]">
            View all →
          </Link>
          <button type="button" aria-label={`Scroll ${shelf.label} left`} onClick={() => scrollByCard(-1)} className="hidden size-9 place-items-center rounded-lg border border-white/10 text-[#f4f7f8] md:grid">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" aria-label={`Scroll ${shelf.label} right`} onClick={() => scrollByCard(1)} className="hidden size-9 place-items-center rounded-lg border border-white/10 text-[#f4f7f8] md:grid">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div ref={scroller} className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {games.map((game) => {
          const count = stats?.[shelf.id]?.[game.slug]?.count ?? 0;
          return (
            <div key={game.slug} className="w-[42%] shrink-0 snap-start sm:w-44 md:w-48">
              <GameCard compact slug={game.slug} name={game.name} href={`/games/${game.slug}?tab=${shelf.id}`} primary={count > 0 ? `${count} ${count === 1 ? "offer" : "offers"}` : shelf.label} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function TrustCard({ title, body }: { title: string; body: string }) {
  return (
    <article className="rounded-xl border border-white/10 bg-[#0f1115]/70 p-4">
      <h3 className="text-sm font-extrabold text-[#f4f7f8]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{body}</p>
    </article>
  );
}
