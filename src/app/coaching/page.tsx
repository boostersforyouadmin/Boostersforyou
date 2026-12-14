import type { Metadata } from "next";

import { SectionBrowse } from "@/components/section-browse";

export const metadata: Metadata = {
  title: "Coaching",
  description: "Book an approved coach by the hour. Payment is held until the session is confirmed.",
};

export default function CoachingPage() {
  return <SectionBrowse section="coaching" />;
}
