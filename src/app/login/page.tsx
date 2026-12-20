"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function LoginPage() {
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") ?? params.get("returnUrl") ?? "";
    router.replace(next.startsWith("/") && !next.startsWith("//") ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  }, [router]);
  return <p className="px-4 py-16 text-sm text-[#c5ced6]">Opening sign in…</p>;
}
