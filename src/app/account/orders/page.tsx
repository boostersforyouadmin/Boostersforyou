import type { Metadata } from "next";

import { OrdersBoard } from "@/components/orders-board";

export const metadata: Metadata = {
  title: "My orders",
  description: "Example orders, or orders saved from checkout in this browser.",
};

export default function OrdersPage() {
  return <OrdersBoard />;
}
