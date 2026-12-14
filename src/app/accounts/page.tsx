import type { Metadata } from "next";

import { SectionBrowse } from "@/components/section-browse";

export const metadata: Metadata = {
  title: "Buy game accounts",
  description: "Seller accounts for each game. Payment is held until delivery is confirmed.",
};

export default function AccountsPage() {
  return <SectionBrowse section="accounts" />;
}
