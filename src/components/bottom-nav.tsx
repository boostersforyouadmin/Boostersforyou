"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Compass, MessageCircle, Search, Store, UserRound } from "lucide-react";

import { UnreadBadge, useUnreadCount } from "@/components/unread-badge";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/hydrated";

const items = [
  { id: "explore", label: "Explore", icon: Compass },
  { id: "search", label: "Search", icon: Search },
  { id: "sell", label: "Sell", icon: Store },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "profile", label: "Profile", icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready } = useAuth();
  const unread = useUnreadCount();
  // Session state is unknown on the server (`ready` is false, so Profile points
  // at /account). Auth can finish before this nav hydrates, which would otherwise
  // make the first client render use /sign-in and mismatch the server HTML.
  const hydrated = useHydrated();

  function focusSearch() {
    const input = [...document.querySelectorAll<HTMLInputElement>("[data-home-search]")].find((item) => item.offsetParent !== null);
    if (input) {
      input.focus();
      input.scrollIntoView({ block: "center" });
      return;
    }
    router.push("/?focus=search");
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0b0d14] pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Mobile">
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.id === "explore"
              ? pathname === "/"
              : item.id === "sell"
                ? pathname.startsWith("/seller")
                : item.id === "messages"
                  ? pathname.startsWith("/messages")
                  : item.id === "profile"
                    ? pathname.startsWith("/account") || pathname.startsWith("/sign-in")
                    : false;
          const className = `flex w-full flex-col items-center gap-1 px-0.5 py-2 text-[10px] leading-none font-medium ${active ? "text-[#c4b5fd]" : "text-[#8b98a5]"}`;
          const body = (
            <>
              <span className="relative">
                <Icon className="size-5" />
                {item.id === "messages" ? (
                  <span className="absolute -top-1.5 -right-2">
                    <UnreadBadge count={unread} />
                  </span>
                ) : null}
              </span>
              {item.label}
            </>
          );
          return (
            <li key={item.id}>
              {item.id === "search" ? (
                <button type="button" onClick={focusSearch} className={className}>
                  {body}
                </button>
              ) : (
                <Link href={item.id === "explore" ? "/" : item.id === "sell" ? "/seller/new" : item.id === "messages" ? "/messages" : !hydrated || !ready || user ? "/account" : "/sign-in"} className={className}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
