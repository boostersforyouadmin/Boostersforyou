"use client";

import { useEffect, useState } from "react";

import { ChatOutlineIcon } from "@/components/header-icons";

export function CrispLauncher() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (window.$crisp) {
        window.$crisp.push(["do", "chat:hide"]);
        setReady(true);
        window.clearInterval(timer);
      }
    }, 300);
    return () => window.clearInterval(timer);
  }, []);

  function openChat() {
    window.$crisp = window.$crisp || [];
    window.$crisp.push(["do", "chat:show"]);
    window.$crisp.push(["do", "chat:open"]);
  }

  if (!ready) return null;
  return (
    <button
      type="button"
      aria-label="Open chat"
      onClick={openChat}
      className="fixed right-4 bottom-[5.5rem] z-40 grid size-12 place-items-center rounded-full border border-white/15 bg-[#0b0d14] text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)] md:bottom-6"
    >
      <ChatOutlineIcon />
    </button>
  );
}
