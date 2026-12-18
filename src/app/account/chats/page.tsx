"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ChatsPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/messages${window.location.search}`);
  }, [router]);
  return <p className="px-4 py-16 text-sm text-[#c5ced6]">Opening messages…</p>;
}
