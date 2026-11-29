"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, Gamepad2, GraduationCap, House, ShoppingCart, Users } from "lucide-react";

import { useCart } from "@/lib/cart";

const items = [
  { href: "/", label: "Home", icon: House },
  { href: "/games", label: "Boosting", icon: Gamepad2 },
  { href: "/accounts", label: "Accounts", icon: Users },
  { href: "/currency", label: "Currency", icon: Coins },
  { href: "/coaching", label: "Coaching", icon: GraduationCap },
  { href: "/cart", label: "Cart", icon: ShoppingCart },
];

export function BottomNav() {
  const pathname = usePathname();
  const { count } = useCart();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0f1115] md:hidden" aria-label="Mobile">
      <ul className="grid grid-cols-6">
        {items.map((item) => {
          const active =
            item.href === "/cart"
              ? pathname.startsWith("/cart") || pathname.startsWith("/checkout")
              : item.href === "/games"
                ? pathname.startsWith("/games")
                : item.href === "/accounts"
                  ? pathname.startsWith("/accounts")
                  : item.href === "/currency"
                    ? pathname.startsWith("/currency")
                    : item.href === "/coaching"
                      ? pathname.startsWith("/coaching")
                      : pathname === "/";
          const Icon = item.icon;
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                className={`flex flex-col items-center gap-1 px-0.5 py-2 text-[10px] leading-none font-medium ${active ? "text-[#22d3ee]" : "text-[#8b98a5]"}`}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {item.href === "/cart" && count > 0 ? (
                    <span className="absolute -top-1.5 -right-2 rounded-full bg-[#22d3ee] px-1 text-[0.6rem] font-bold text-[#041316]">
                      {count}
                    </span>
                  ) : null}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
