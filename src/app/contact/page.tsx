import type { Metadata } from "next";

import { OrderForm } from "@/components/order-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Request a Boostersforyou quote. The form stays in your browser.",
};

export default function ContactPage() {
  return <OrderForm />;
}
