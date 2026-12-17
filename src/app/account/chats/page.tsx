import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Messages" };

export default function ChatsPage() {
  return (
    <AccountPlaceholder
      title="Messages"
      body="Order messages will appear here when a buyer or seller writes on an order."
    />
  );
}
