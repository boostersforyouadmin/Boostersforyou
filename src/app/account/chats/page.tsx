import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Chats with booster" };

export default function ChatsPage() {
  return (
    <AccountPlaceholder
      title="Chats with booster"
      body="Booster chat is not connected. This page is a placeholder for messages about an order."
    />
  );
}
