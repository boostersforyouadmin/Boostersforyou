import type { Metadata } from "next";

import { AccountPlaceholder } from "@/components/account-placeholder";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <AccountPlaceholder
      title="Profile"
      body="This is the name and email on your account."
      showProfile
    />
  );
}
