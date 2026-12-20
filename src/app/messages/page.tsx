import type { Metadata } from "next";
import { Suspense } from "react";

import { MessageInbox } from "@/components/message-inbox";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <div className="site-shell flex flex-col py-4 xl:h-[calc(100vh-4rem)]">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Account</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white">Messages</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-[#c5ced6]">Loading messages…</p>}>
        <MessageInbox base="messages" />
      </Suspense>
    </div>
  );
}
