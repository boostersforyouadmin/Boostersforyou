import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <AccountPlaceholder
      title="Settings"
      body="Settings are not live yet. Prices follow the currency in the header. A real sign-in provider can replace the demo session later."
    />
  );
}