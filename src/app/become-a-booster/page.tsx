import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Become a booster",
  description: "Booster applications for Boostersforyou are not open yet.",
};

export default function BecomeABoosterPage() {
  return (
    <article className="mx-auto w-full max-w-2xl px-4 py-16">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Boosters</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Applications opening soon</h1>
      <p className="mt-4 text-sm leading-6 text-[#c5ced6] sm:text-base">
        We&apos;re hiring PRO players who main a competitive title and want extra work. The application form is not live yet. Check back here when applications open.
      </p>
      <Link href="/#games" className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#041316]">
        Browse games
      </Link>
    </article>
  );
}
