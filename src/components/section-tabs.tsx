import Link from "next/link";

const tabs = [
  { key: "boosting", href: "/", label: "Boosting" },
  { key: "accounts", href: "/?tab=accounts", label: "Accounts" },
  { key: "currency", href: "/currency", label: "Currency" },
  { key: "coaching", href: "/coaching", label: "Coaching" },
] as const;

export function SectionTabs({ active }: { active: (typeof tabs)[number]["key"] }) {
  return (
    <div className="grid w-full grid-cols-4 rounded-xl bg-[rgba(255,255,255,0.045)] p-1" role="navigation" aria-label="Browse">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          scroll={tab.key === "accounts" ? false : undefined}
          className={`flex h-10 min-w-0 items-center justify-center rounded-lg px-1 text-[11px] leading-none font-semibold whitespace-nowrap sm:h-11 sm:text-sm ${
            active === tab.key ? "bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] text-[#ffffff]" : "text-[#c5ced6]"
          }`}
          aria-current={active === tab.key ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
