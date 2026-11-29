import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <AccountPlaceholder
      title="Notifications"
      body="Order updates are not sent yet. This page is a placeholder until a real account provider is connected."
    />
  );
}
