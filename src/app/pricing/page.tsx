import type { Metadata } from "next";

import { Pricing } from "@/components/pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Typical starting rates for Boostersforyou services.",
};

export default function PricingPage() {
  return <Pricing />;
}
