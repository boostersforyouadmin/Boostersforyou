import type { Metadata } from "next";

import { BecomeSeller } from "@/components/become-seller";

export const metadata: Metadata = {
  title: "Become a Seller",
  description: "Create a seller account and list boosting, accounts, currency, or coaching.",
};

export default function BecomeASellerPage() {
  return <BecomeSeller />;
}
