import type { Metadata } from "next";

import { SectionBrowse } from "@/components/section-browse";

export const metadata: Metadata = {
  title: "Games",
  description: "Every game on the Boostersforyou desk.",
};

export default function GamesPage() {
  return <SectionBrowse section="boosting" />;
}
