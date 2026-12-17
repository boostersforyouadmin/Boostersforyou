import type { Metadata } from "next";
import { Suspense } from "react";

import { OrderForm } from "@/components/order-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Request a written quote from Boostersforyou.",
};

export default function ContactPage() {
  return (
    <Suspense fallback={<p className="px-5 py-16 text-sm text-[#c5ced6]">Loading the form…</p>}>
      <OrderForm />
    </Suspense>
  );
}
