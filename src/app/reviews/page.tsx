import type { Metadata } from "next";

import { Testimonials } from "@/components/testimonials";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Example review placeholders. Not real customers.",
};

export default function ReviewsPage() {
  return <Testimonials />;
}
