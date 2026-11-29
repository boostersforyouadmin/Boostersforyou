import Link from "next/link";
import { Gem, LayoutGrid, RefreshCw, Star } from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import { exampleReviews } from "@/lib/example-reviews";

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
          Trusted by gamers across Australia
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-[#c5ced6] sm:text-base">
          Hand-played boosts, in the currency you pick, for the games you already play.
        </p>
        <Link
          href="#games"
          className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#041316]"
        >
          Get started
        </Link>
      </section>

      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <li key={feature.title} className="rounded-2xl border border-white/10 bg-[#171a21] p-5 text-left">
            <span className="grid size-10 place-items-center rounded-lg border border-[#22d3ee]/70 text-[#22d3ee]">
              <feature.icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-bold text-white">{feature.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{feature.body}</p>
          </li>
        ))}
      </ul>

      <section className="mt-12" aria-labelledby="example-reviews-heading">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Example reviews</p>
        <h2 id="example-reviews-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          What our clients say
        </h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {exampleReviews.map((review) => (
            <li key={review.id} className="rounded-2xl border border-white/10 bg-[#171a21] p-5 text-left">
              <p className="flex gap-0.5 text-[#22d3ee]" aria-label={`${review.stars} stars`}>
                {Array.from({ length: review.stars }, (_, index) => (
                  <Star key={index} className="size-4 fill-[#22d3ee]" aria-hidden="true" />
                ))}
              </p>
              <p className="mt-3 text-sm leading-6 text-white">&ldquo;{review.quote}&rdquo;</p>
              <p className="mt-4 text-sm">
                <span className="font-semibold text-white">{review.name}</span>{" "}
                <span className="text-[#22d3ee]">{review.tag}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-white/10 border-l-4 border-l-[#22d3ee] bg-[#171a21] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-white">We&apos;re hiring PRO players</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#c5ced6]">
            If you main a competitive title and want extra work, apply to boost with us.
          </p>
        </div>
        <Link
          href="/become-a-booster"
          className="inline-flex h-11 items-center justify-center rounded-lg border border-[#22d3ee] px-4 text-sm font-semibold text-[#22d3ee] sm:shrink-0"
        >
          Become a booster
        </Link>
      </section>
    </div>
  );
}
