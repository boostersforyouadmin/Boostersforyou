import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a buyer account, or a seller account to list boosting, accounts, currency, and coaching.",
};

export default function SignUpPage() {
  return <AuthScreen mode="sign-up" />;
}
