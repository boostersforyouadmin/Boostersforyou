import { SectionHeading } from "@/components/section-heading";
import { testimonials } from "@/lib/content";

export function Testimonials() {
  return (
    <section id="reviews" className="scroll-mt-20 border-y border-white/8 bg-white/2 py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHeading eyebrow="Reviews" title="What players say">
          Verified reviews will be published here. The cards below are not customer reviews.
        </SectionHeading>
        <ul className="mt-6 grid gap-4 lg:grid-cols-3">
          {testimonials.map((item) => (
            <li
              key={item.id}
              className="relative overflow-hidden rounded-2xl bg-card p-5 ring-1 ring-dashed ring-amber-200/40"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-[0.68rem] tracking-[0.16em] text-amber-200 uppercase">
                  {item.label}
                </p>
                <span className="rounded-full bg-amber-300/15 px-2 py-0.5 font-mono text-[0.62rem] tracking-wider text-amber-100 uppercase">
                  Example only
                </span>
              </div>
              <p className="mt-4 text-sm leading-6 text-foreground/90">“{item.quote}”</p>
              <p className="mt-5 text-sm text-muted-foreground">{item.attribution}</p>
              <p className="mt-1 font-mono text-[0.65rem] tracking-wider text-muted-foreground uppercase">
                {item.scenario}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
