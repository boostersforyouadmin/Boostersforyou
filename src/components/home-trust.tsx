import Link from "next/link";
import { Gem, LayoutGrid, RefreshCw } from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import { EbayReviewList } from "@/components/ebay-reviews";

const features = [
  {
    icon: Gem,
    title: "Best value",
    body: "Straightforward prices. You see the total before you pay, with no added fees at checkout.",
  },
  {
    icon: RefreshCw,
    title: "Money-back guarantee",
    body: "If we can't complete your order, you get your money back. No runaround.",
  },
  {
    icon: LayoutGrid,
    title: "Every game in one place",
    body: "Rank boosts, carries and coaching across the catalogue, all in one cart.",
  },
];

export function HomeTrust() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-16">
      <section className="text-center">
        <p className="flex justify-center">
          <BrandLogo variant="short" alt="Boostersforyou" className="h-8 w-auto" />
        </p>
        <h2 className="mx-auto mt-4 max-w-xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Trusted by gamers worldwide
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-[#c5ced6] sm:text-base">
          Hand-played boosts, in the currency you pick, for the games you already play.
        </p>
        <Link
          href="#games"
          className="mt-6 inline-flex h-11 items-center rounded-lg bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-5 text-sm font-semibold text-[#ffffff]"
        >
          Get started
        </Link>
      </section>

      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <li key={feature.title} className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5 text-left">
            <span className="grid size-10 place-items-center rounded-lg border border-[#c4b5fd]/70 text-[#c4b5fd]">
              <feature.icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-bold text-white">{feature.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{feature.body}</p>
          </li>
        ))}
      </ul>

      <section className="mt-12" aria-labelledby="ebay-reviews-heading">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Verified eBay feedback</p>
        <h2 id="ebay-reviews-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          What our clients say
        </h2>
        <div className="mt-5">
          <EbayReviewList featuredOnly />
        </div>
      </section>

      <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-white/10 border-l-4 border-l-[#c4b5fd] bg-[rgba(255,255,255,0.045)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-white">Sell on Boostersforyou</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#c5ced6]">
            List boosting, accounts, currency, or coaching. Create a seller account and open the seller desk. No application.
          </p>
        </div>
        <Link
          href="/become-a-seller"
          className="inline-flex h-11 items-center justify-center rounded-lg border border-[#c4b5fd] px-4 text-sm font-semibold text-[#c4b5fd] sm:shrink-0"
        >
          Become a Seller
        </Link>
      </section>

    </div>
  );
}
