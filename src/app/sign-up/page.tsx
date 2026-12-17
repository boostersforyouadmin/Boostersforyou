import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a Boostersforyou account.",
};

export default function SignUpPage() {
  return <AuthScreen mode="sign-up" />;
}
