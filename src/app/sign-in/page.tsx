import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Demo sign-in for Boostersforyou. Any email and password stays on this device.",
};

export default function SignInPage() {
  return <AuthScreen mode="sign-in" />;
}
