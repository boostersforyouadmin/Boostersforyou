import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Boostersforyou.",
};

export default function SignInPage() {
  return <AuthScreen mode="sign-in" />;
}
