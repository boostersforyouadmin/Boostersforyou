import type { Metadata } from "next";

import { SellerSignup } from "@/components/seller-signup";

export const metadata: Metadata = {
  title: "Create a seller account",
  description: "Sign up and start selling. No application, and no waiting for approval.",
};

export default function SellerSignupPage() {
  return <SellerSignup />;
}
