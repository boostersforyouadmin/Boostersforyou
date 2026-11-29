import type { Metadata } from "next";

import { SellerDesk } from "@/components/seller-desk";
import { listCurrencyGames } from "@/lib/currency-market";

export const metadata: Metadata = {
  title: "Seller dashboard",
  description: "Create currency listings and see earnings after the site fee.",
};

export default function SellerDashboardPage() {
  return <SellerDesk games={listCurrencyGames()} />;
}
