import Link from "next/link";

export function SectionCtas({
  applyHref,
  applyLabel,
  dashboardHref,
  dashboardLabel,
}: {
  applyHref: string;
  applyLabel: string;
  dashboardHref: string;
  dashboardLabel: string;
}) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <Link
        href={applyHref}
        className="inline-flex h-11 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff] sm:px-4"
      >
        {applyLabel}
      </Link>
      <Link
        href={dashboardHref}
        className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 px-3 text-sm font-bold text-white sm:px-4"
      >
        {dashboardLabel}
      </Link>
    </div>
  );
}
