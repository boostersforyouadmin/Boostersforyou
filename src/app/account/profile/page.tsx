import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <AccountPlaceholder
      title="Profile"
      body="This is the demo profile stored in this browser. Edits are not saved, and the account is not a real customer record."
      showProfile
    />
  );
}
