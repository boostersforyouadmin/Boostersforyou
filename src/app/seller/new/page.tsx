import type { Metadata } from "next";

import { NewListingForm } from "@/components/new-listing-form";

export const metadata: Metadata = {
  title: "New listing",
  description: "Publish a boosting, account, currency, or coaching listing.",
};

export default function NewListingPage() {
  return <NewListingForm />;
}
