"use client";

import { SectionHeading } from "@/components/section-heading";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faqs } from "@/lib/content";

export function FaqList() {
  return (
    <section id="faq" className="scroll-mt-20 py-20">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading eyebrow="FAQ" title="The questions worth asking before a login changes hands.">
          Straight answers, including the ones that make boosting sound less
          magical. If yours is missing, put it on the form.
        </SectionHeading>
        <Accordion multiple className="rounded-2xl bg-card px-4 border border-border shadow-sm sm:px-5">
          {faqs.map((item) => (
            <AccordionItem key={item.id} value={item.id} className="border-white/10">
              <AccordionTrigger className="py-4 text-base hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p className="leading-6">{item.answer}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
