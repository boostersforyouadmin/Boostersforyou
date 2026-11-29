import type { Metadata } from "next";

import { CoachingBrowser } from "@/components/coaching-browser";
import { SectionTabs } from "@/components/section-tabs";

export const metadata: Metadata = {
  title: "Coaching",
  description: "Book an approved coach by the hour. Payment is held until the session is confirmed.",
};

export default function CoachingPage() {
  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-8 pb-24">
        <SectionTabs active="coaching" />
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Approved coaches</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">Coaching</h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          Pick a game, then book a session with an approved coach. Payment is held until you confirm the session.
        </p>
        <CoachingBrowser />
      </section>
    </>
  );
}
