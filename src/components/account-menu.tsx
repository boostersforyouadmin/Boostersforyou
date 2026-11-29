"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Banknote, LogOut } from "lucide-react";

import { useCurrency } from "@/lib/currency-context";
import { initials, useAuth } from "@/lib/auth";
import { accountLinks } from "@/lib/account-nav";

export function AccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const { currency, format } = useCurrency();
  const pathname = usePathname();
  const router = useRouter();
  if (!user) return null;

  function leave() {
    signOut();
    onNavigate?.();
    router.push("/");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="rounded-2xl border border-white/10 bg-[#171a21] p-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full border border-[#22d3ee] text-sm font-bold text-[#22d3ee]">
            {initials(user.name)}
          </span>
          <span>
            <span className="block font-semibold text-white">{user.name}</span>
            <span className="block text-sm text-[#22d3ee]">Example account</span>
          </span>
        </div>
      </div>
      <div className="mt-3 rounded-2xl border border-white/10 bg-[#171a21] px-4 py-3">
        <p className="text-sm text-[#c5ced6]">Site credit</p>
        <p className="mt-1 text-xl font-extrabold text-white">
          {format(0)}
        </p>
      </div>
      <nav className="mt-3 flex flex-col gap-1" aria-label="Account">
        {accountLinks.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${active ? "bg-[#134e4a] text-[#22d3ee]" : "text-white hover:bg-white/5"}`}
            >
              <Icon className="size-5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <div className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-white">
          <span className="flex items-center gap-3">
            <Banknote className="size-5" aria-hidden="true" />
            Currency
          </span>
          <span className="rounded-lg bg-[#0f1115] px-2 py-1 text-xs">{currency}</span>
        </div>
      </nav>
      <button
        type="button"
        onClick={leave}
        className="mt-auto flex items-center gap-3 px-3 py-4 text-sm font-semibold text-white"
      >
        <LogOut className="size-5" aria-hidden="true" />
        Log out
      </button>
    </div>
  );
}
