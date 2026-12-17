import type { Metadata } from "next";

import { OrderForm } from "@/components/order-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Request a written quote from Boostersforyou.",
};

export default function ContactPage() {
  return <OrderForm />;
}
