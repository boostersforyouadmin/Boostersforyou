"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SignupPage() {
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") ?? params.get("returnUrl") ?? "";
    router.replace(next.startsWith("/") && !next.startsWith("//") ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up");
  }, [router]);
  return <p className="px-4 py-16 text-sm text-[#c5ced6]">Opening create account…</p>;
}
