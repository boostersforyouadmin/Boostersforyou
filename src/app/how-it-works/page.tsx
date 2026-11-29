import type { Metadata } from "next";

import { HowItWorks } from "@/components/how-it-works";
import { WhyUs } from "@/components/why-us";

export const metadata: Metadata = {
  title: "How it works",
  description: "How a Boostersforyou order is quoted and played.",
};

export default function HowPage() {
  return (
    <>
      <HowItWorks />
      <WhyUs />
    </>
  );
}
