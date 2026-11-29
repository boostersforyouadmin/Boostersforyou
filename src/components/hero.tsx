import Link from "next/link";
import { Zap } from "lucide-react";

export function Hero() {
  return (
    <section className="relative overflow-hidden px-5 pt-10 pb-6 text-center sm:pt-16">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,rgba(120,16,32,0.55),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-3xl">
        <h1 className="font-heading text-5xl leading-[0.9] font-medium tracking-wide text-white sm:text-7xl">
          CLIMB
          <br />
          THE RANKS
        </h1>
        <div className="mx-auto mt-6 flex items-center justify-center gap-4 text-primary" aria-hidden="true">
          <span className="h-px w-16 bg-primary sm:w-24" />
          <svg viewBox="0 0 24 24" className="size-3.5 fill-current">
            <path d="m12 2 2.2 6.6H21l-5.4 4 2.1 6.6L12 15.6 6.3 19.2 8.4 12.6 3 8.6h6.8L12 2Z" />
          </svg>
          <span className="h-px w-16 bg-primary sm:w-24" />
        </div>
        <p className="mt-5 text-[0.72rem] tracking-[0.32em] text-foreground/80 uppercase sm:text-xs">
          Premium boosting. Real results.
        </p>
        <Link
          href="#games"
          className="mt-8 inline-flex items-center gap-2 border border-[#f0d78c] bg-linear-to-b from-[#f6e7b2] to-[#c6a15a] px-6 py-3 font-heading text-sm tracking-[0.22em] text-[#2a1c06] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
        >
          <Zap className="size-4" aria-hidden="true" />
          Start boosting
        </Link>
        <p className="mx-auto mt-5 max-w-md text-xs leading-5 text-muted-foreground">
          Bryce Cairney’s Australian desk. Quotes are confirmed in
          writing. Prices on this page are placeholders.
        </p>
      </div>
    </section>
  );
}
