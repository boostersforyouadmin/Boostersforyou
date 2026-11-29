import { SectionTabs } from "@/components/section-tabs";

export default function CurrencyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="mx-auto w-full max-w-7xl px-4 pt-8">
        <SectionTabs active="currency" />
      </div>
      {children}
    </>
  );
}
