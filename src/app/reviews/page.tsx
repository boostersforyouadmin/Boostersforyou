import type { Metadata } from "next";

import { Testimonials } from "@/components/testimonials";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Reviews on Boostersforyou.",
};

export default function ReviewsPage() {
  return <Testimonials />;
}
