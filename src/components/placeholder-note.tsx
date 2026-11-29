export function PlaceholderNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-primary/35 bg-primary/8 px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
      <span className="font-mono text-[0.68rem] font-medium tracking-[0.18em] text-primary uppercase">
        Placeholder
      </span>
      <p className="text-sm leading-6 text-foreground/90">{children}</p>
    </div>
  );
}
