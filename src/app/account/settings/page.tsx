import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <AccountPlaceholder
      title="Settings"
      body="Prices follow the currency selected in the header."
    />
  );
}