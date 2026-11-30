import type { Metadata } from "next";
import { Suspense } from "react";

import { ApplyForm } from "@/components/apply-form";

export const metadata: Metadata = {
  title: "Staff application",
  description: "Apply to boost, coach, or sell on Boostersforyou.",
};

export default function ApplyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 pt-8 pb-28">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Work with us</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Staff application</h1>
      <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
        Choose one or more roles. Applications stay pending until they are approved. Payout shares below are for applicants only.
      </p>
      <Suspense fallback={<p className="mt-6 text-sm text-[#c5ced6]">Loading the form…</p>}>
        <ApplyForm />
      </Suspense>
    </article>
  );
}
