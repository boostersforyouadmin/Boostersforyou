"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Banknote, LayoutDashboard, LogOut, Store } from "lucide-react";

import { UnreadBadge, useUnreadCount } from "@/components/unread-badge";
import { useCurrency } from "@/lib/currency-context";
import { initials, useAuth } from "@/lib/auth";
import { accountLinks } from "@/lib/account-nav";

export function AccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const { currency, format } = useCurrency();
  const pathname = usePathname();
  const router = useRouter();
  const unread = useUnreadCount();
  if (!user) return null;

  function leave() {
    signOut();
    onNavigate?.();
    router.push("/");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full border border-[#c4b5fd] text-sm font-bold text-[#c4b5fd]">
            {initials(user.name)}
          </span>
          <span>
            <span className="block font-semibold text-white">{user.name}</span>
            <span className="block text-sm text-[#c4b5fd]">{user.seller ? "Seller account" : "Buyer account"}</span>
          </span>
        </div>
      </div>
      <div className="mt-3 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] px-4 py-3">
        <p className="text-sm text-[#c5ced6]">Site credit</p>
        <p className="mt-1 text-xl font-extrabold text-white">
          {format(0)}
        </p>
      </div>
      <nav className="mt-3 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" aria-label="Account">
        <p className="px-3 pt-2 text-xs font-bold tracking-[0.14em] text-[#8b98a5]">BUYER ACCOUNT</p>
        {accountLinks.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${active ? "bg-[rgba(139,92,246,0.28)] text-[#c4b5fd]" : "text-white hover:bg-white/5"}`}
            >
              <Icon className="size-5" aria-hidden="true" />
              {item.label}
              {item.href === "/messages" ? <span className="ml-auto"><UnreadBadge count={unread} /></span> : null}
            </Link>
          );
        })}
        {user.seller ? (
          <>
            <p className="px-3 pt-3 text-xs font-bold tracking-[0.14em] text-[#8b98a5]">SELLER DESK</p>
            {[
              { href: "/seller", label: "Seller Desk", icon: LayoutDashboard },
              { href: "/seller?view=listings", label: "Listings", icon: Store },
              { href: "/seller?view=orders", label: "Sold orders", icon: Store },
              { href: "/seller?view=payouts", label: "Payouts", icon: Banknote },
              { href: "/seller?view=messages", label: "Messages", icon: Store },
            ].map((item) => (
              <Link key={item.href} href={item.href} onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-white hover:bg-white/5">
                <item.icon className="size-5" aria-hidden="true" />
                {item.label}
                {item.href === "/seller?view=messages" ? <span className="ml-auto"><UnreadBadge count={unread} /></span> : null}
              </Link>
            ))}
          </>
        ) : (
          <Link href="/become-a-seller" onClick={onNavigate} className="mt-2 flex items-center gap-3 rounded-xl bg-[rgba(139,92,246,0.28)] px-3 py-3 text-sm font-bold text-[#c4b5fd]">
            <Store className="size-5" aria-hidden="true" />
            Become a Seller
          </Link>
        )}
        <div className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-white">
          <span className="flex items-center gap-3">
            <Banknote className="size-5" aria-hidden="true" />
            Currency
          </span>
          <span className="rounded-lg bg-[#0b0d14] px-2 py-1 text-xs">{currency}</span>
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
