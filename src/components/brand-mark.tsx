import { cn } from "cn";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex flex-col items-center text-primary", className)}>
      <svg viewBox="0 0 64 56" className="h-10 w-12" aria-hidden="true">
        <path
          d="M6 30 16 12l8 12L32 6l8 18 8-12 10 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d="M10 32h44" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d="M34 32 24 44h8l-4 10 16-16h-9l-1-6Z" fill="currentColor" />
      </svg>
      <span className="mt-1 font-heading text-[0.72rem] tracking-[0.28em] text-primary">
        BOOSTERSFORYOU
      </span>
    </span>
  );
}
