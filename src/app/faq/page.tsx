import type { Metadata } from "next";

import { FaqList } from "@/components/faq-list";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Questions about Boostersforyou orders, safety, and placeholder prices.",
};

export default function FaqPage() {
  return <FaqList />;
}
