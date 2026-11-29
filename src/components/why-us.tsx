import { LockKeyhole, ShieldCheck, Undo2, Users } from "lucide-react";

import { SectionHeading } from "@/components/section-heading";
import { reasons } from "@/lib/content";

const icons = [LockKeyhole, ShieldCheck, Users, Undo2];

export function WhyUs() {
  return (
    <section id="why" className="scroll-mt-20 py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHeading eyebrow="Why choose us" title="Quiet handling. Manual play. A refund rule you can read.">
          No order counts, no star ratings, no “trusted by thousands”. Those
          numbers are not on this site because we will not invent them.
        </SectionHeading>
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {reasons.map((reason, index) => {
            const Icon = icons[index] ?? ShieldCheck;
            return (
              <li key={reason.title} className="rounded-2xl bg-card p-6 border border-border shadow-sm">
                <span className="grid size-11 place-items-center rounded-xl bg-primary/12 text-primary">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-medium">{reason.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{reason.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
