"use client";

import Link from "next/link";
import { MessageCircle, X } from "lucide-react";
import { useState } from "react";

export function SupportButton() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed right-4 bottom-4 z-30 sm:right-6 sm:bottom-6">
      {open ? (
        <div className="mb-3 w-[min(100vw-2rem,20rem)] border border-primary/50 bg-[#14080c] p-4 text-left shadow-2xl">
          <p className="font-mono text-[0.68rem] tracking-[0.16em] text-primary uppercase">
            Placeholder
          </p>
          <p className="mt-2 font-heading text-lg tracking-wide">Support is not connected</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            This button is a stand-in for live chat. Nothing is sent. Use the quote form.
          </p>
          <Link
            href="/#order"
            className="mt-3 inline-flex font-heading text-sm tracking-[0.14em] text-primary uppercase"
            onClick={() => setOpen(false)}
          >
            Go to the quote form
          </Link>
        </div>
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close support note" : "Open support note"}
        onClick={() => setOpen((value) => !value)}
        className="grid size-14 place-items-center rounded-full border border-[#f0d78c] bg-linear-to-b from-[#f6e7b2] to-[#c6a15a] text-[#2a1c06] shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}
