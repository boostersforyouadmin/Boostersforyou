export function SectionHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="max-w-2xl">
      <p className="font-heading text-[0.72rem] font-medium tracking-[0.22em] text-primary uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-heading text-3xl leading-tight font-medium tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {children ? (
        <p className="mt-4 text-base leading-7 text-muted-foreground">{children}</p>
      ) : null}
    </div>
  );
}
