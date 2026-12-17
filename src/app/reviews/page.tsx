import type { Metadata } from "next";

import { Testimonials } from "@/components/testimonials";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Verified eBay buyer feedback for the boostersforyou store.",
};

export default function ReviewsPage() {
  return <Testimonials />;
}
