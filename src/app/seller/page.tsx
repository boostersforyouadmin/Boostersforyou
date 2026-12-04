import type { Metadata } from "next";

import { SellerHub } from "@/components/seller-hub";

export const metadata: Metadata = {
  title: "Seller desk",
  description: "Post listings, deliver orders, and see what you will be paid.",
};

export default function SellerPage() {
  return <SellerHub />;
}
