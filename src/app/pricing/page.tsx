import type { Metadata } from "next";

import { Pricing } from "@/components/pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Placeholder prices for Boostersforyou. Not live quotes.",
};

export default function PricingPage() {
  return <Pricing />;
}
