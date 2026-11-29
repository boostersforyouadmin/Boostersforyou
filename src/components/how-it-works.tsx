import { Gamepad2, ShieldCheck, Trophy } from "lucide-react";

const steps = [
  {
    number: "1",
    title: "Choose your game",
    body: "Select the title and the rank, raid, or unlock you want. NA, EU, OCE, and other servers are quoted when we can queue there.",
    icon: Gamepad2,
  },
  {
    number: "2",
    title: "We match and quote",
    body: "A vetted player is lined up. The Boostersforyou team confirms the price in writing before anyone queues. The figures on this site are samples.",
    icon: ShieldCheck,
  },
  {
    number: "3",
    title: "Climb",
    body: "Piloted, duo, or coaching. You get progress notes. When a piloted order ends, change the password. This form never sends a login.",
    icon: Trophy,
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-28 px-5 py-12">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex items-center gap-4">
          <h2 className="font-heading text-lg tracking-[0.22em] text-primary sm:text-xl">
            HOW IT WORKS
          </h2>
          <span className="h-px flex-1 bg-primary/50" />
        </div>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.number} className="text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-full border border-primary text-primary">
                <span className="sr-only">Step {step.number}</span>
                <step.icon className="size-7" aria-hidden="true" />
              </div>
              <p className="mt-3 font-heading text-sm tracking-[0.2em] text-primary">{step.number}</p>
              <h3 className="mt-3 font-heading text-sm tracking-[0.14em] uppercase">{step.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
