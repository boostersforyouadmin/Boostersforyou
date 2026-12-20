"use client";

import { useState } from "react";

const faqs = [
  {
    q: "How does Buyer Protection work?",
    a: "When you pay, Boostersforyou holds payment until you confirm delivery. If the seller doesn't deliver what was listed, you can open a dispute from your order page and our support team will review it and refund you where appropriate.",
  },
  {
    q: "How fast will my boost or order start?",
    a: "Each offer shows the seller's estimated start time, and raid or scheduled services show upcoming run times directly on the offer page. Online sellers usually respond and start within minutes.",
  },
  {
    q: "Can I message the seller before buying?",
    a: "Yes. Click into any offer to message the seller directly on Boostersforyou, ask questions about timing or requirements, and confirm details before placing your order.",
  },
  {
    q: "What if something goes wrong with my order?",
    a: "Your payment is held by Boostersforyou until you confirm delivery. If anything isn't delivered as described, open a dispute from your order page and our 24/7 support team will step in to resolve it.",
  },
  {
    q: "What payment methods can I use?",
    a: "You can pay securely with major credit and debit cards, Apple Pay, and Google Pay at checkout.",
  },
];

const steps = [
  { title: "Choose your offer", body: "Pick a service and seller, then pay securely by card, Apple Pay or Google Pay." },
  { title: "Boostersforyou holds payment", body: "Boostersforyou holds payment until you confirm delivery, so the seller is only paid once your order is complete." },
  { title: "Confirm & release payout", body: "Check your order is done, confirm delivery, and leave a review to help other buyers." },
];

export function GamePageHelp() {
  const [open, setOpen] = useState(0);

  return (
    <div className="mt-8 space-y-6">
      <section className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#c4b5fd] uppercase">Buyer Protection</p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#f8fafc]">How ordering works</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Buyer Protection on every order", "Message sellers before you buy", "24/7 support"].map((pill) => (
              <span key={pill} className="rounded-full border border-white/10 px-3 py-1 text-xs font-semibold text-[#c5ced6]">
                {pill}
              </span>
            ))}
          </div>
        </div>
        <ol className="mt-4 grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-xl bg-[rgba(255,255,255,0.04)] p-4">
              <span className="grid size-8 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-sm font-extrabold text-[#ffffff]">{index + 1}</span>
              <h3 className="mt-3 font-bold text-[#f8fafc]">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#c5ced6]">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#c4b5fd] uppercase">Help</p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#f8fafc]">Frequently asked questions</h2>
          <p className="mt-2 text-sm leading-6 text-[#c5ced6]">Quick answers about ordering, delivery and Buyer Protection.</p>
          <div className="mt-4 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4">
            <p className="text-sm font-semibold text-[#f8fafc]">Still need help? Our support team is available 24/7.</p>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-4">
          {faqs.map((item, index) => {
            const expanded = open === index;
            return (
              <div key={item.q} className="border-b border-white/10 last:border-b-0">
                <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? -1 : index)} className="flex w-full items-center justify-between gap-3 py-4 text-left text-sm font-bold text-[#f8fafc]">
                  {item.q}
                  <span className="text-[#c4b5fd]" aria-hidden="true">
                    {expanded ? "−" : "+"}
                  </span>
                </button>
                {expanded ? <p className="pb-4 text-sm leading-6 text-[#c5ced6]">{item.a}</p> : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
