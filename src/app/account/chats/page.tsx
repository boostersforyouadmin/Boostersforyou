import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Chats with booster" };

export default function ChatsPage() {
  return (
    <AccountPlaceholder
      title="Chats with booster"
      body="Order messages will appear here when chat is available on an order."
    />
  );
}
