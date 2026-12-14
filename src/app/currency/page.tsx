import type { Metadata } from "next";

import { SectionBrowse } from "@/components/section-browse";

export const metadata: Metadata = {
  title: "Currency",
  description: "Seller listings for in-game currency. The site holds payment until delivery is confirmed.",
};

export default function CurrencyPage() {
  return <SectionBrowse section="currency" />;
}
