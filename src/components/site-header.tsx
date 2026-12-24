"use client";

import Link from "next/link";
import { Menu, MessageCircle, Search, UserRound, X } from "lucide-react";
import { CartOutlineIcon } from "@/components/header-icons";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { AccountMenu } from "@/components/account-menu";
import { UnreadBadge, useUnreadCount } from "@/components/unread-badge";
import { BrandLogo } from "@/components/brand-logo";
import { CurrencySelect } from "@/components/currency-select";
import { SiteSearch } from "@/components/site-search";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";

const links = [
  { href: "/games", label: "Boosting" },
  { href: "/currency", label: "Currency" },
  { href: "/accounts", label: "Accounts" },
  { href: "/coaching", label: "Coaching" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/faq", label: "FAQ" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
  { href: "/cart", label: "Cart" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
];

export function SiteHeader() {
  const { count } = useCart();
  const { user } = useAuth();
  const unread = useUnreadCount();
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!open && !accountOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, accountOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0d14]/75 backdrop-blur-md">
      <div className="site-shell flex h-16 items-center gap-3">
        <Link href="/" aria-label="Boostersforyou" className="flex min-w-0 shrink items-center">
          <BrandLogo variant="short" className="h-8 w-auto sm:hidden" />
          <BrandLogo variant="lockup" className="hidden h-8 w-auto sm:block" />
        </Link>
        <div className="hidden min-w-0 flex-1 md:block">
          <SiteSearch />
        </div>
        <button
          type="button"
          aria-label={searchOpen ? "Close search" : "Search"}
          aria-expanded={searchOpen}
          onClick={() => setSearchOpen((value) => !value)}
          className="grid size-11 place-items-center rounded-xl text-white md:hidden"
        >
          <Search className="size-5" />
        </button>
        <Link
          href={user?.seller ? "/seller" : "/become-a-seller"}
          className="hidden h-10 shrink-0 items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-3 text-sm font-bold text-[#ffffff] md:inline-flex"
        >
          {user?.seller ? "Seller Desk" : "Become a Seller"}
        </Link>
        <div className="relative z-10 ml-auto flex shrink-0 items-center gap-1 md:ml-1">
          <CurrencySelect />
          {user ? (
            <Link href="/messages" aria-label={unread ? `Messages, ${unread} unread` : "Messages"} className="relative grid size-11 place-items-center rounded-xl text-white">
              <MessageCircle className="size-5" />
              <span className="absolute top-1 right-1">
                <UnreadBadge count={unread} />
              </span>
            </Link>
          ) : null}
          <Link
            href="/cart"
            aria-label={count ? `Cart, ${count} items` : "Cart"}
            className="relative grid size-11 place-items-center rounded-xl text-white"
          >
            <CartOutlineIcon className="size-5" />
            {count > 0 ? (
              <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-[linear-gradient(135deg,#6366f1,#8b5cf6)] px-1 text-[0.65rem] font-bold text-[#ffffff]">
                {count}
              </span>
            ) : null}
            </Link>
          {user ? (
            <button
              type="button"
              aria-label="Open account menu"
              aria-expanded={accountOpen}
              aria-controls="account-menu"
              onClick={() => {
                setOpen(false);
                setAccountOpen(true);
              }}
              className="grid size-11 place-items-center rounded-xl bg-[rgba(139,92,246,0.28)] text-[#c4b5fd]"
            >
              <UserRound className="pointer-events-none size-5" />
            </button>
          ) : (
            <Link href="/sign-in" aria-label="Sign in" className="grid size-11 place-items-center rounded-xl text-white">
              <UserRound className="size-5" />
            </Link>
          )}
          {accountOpen
            ? createPortal(
                <div className="fixed inset-0 z-[80]">
                  <button type="button" aria-label="Close account menu" className="absolute inset-0 bg-black/50" onClick={() => setAccountOpen(false)} />
                  <div
                    id="account-menu"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Account"
                    className="absolute inset-y-0 right-0 flex w-[min(100%-3rem,20rem)] flex-col border-l border-[rgba(255,255,255,0.14)] bg-[#111420] p-4 shadow-2xl"
                  >
                    <AccountMenu onNavigate={() => setAccountOpen(false)} />
                  </div>
                </div>,
                document.body,
              )
            : null}
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => {
              setAccountOpen(false);
              setOpen(true);
            }}
            className="grid size-11 place-items-center rounded-xl text-white"
          >
            <Menu className="pointer-events-none size-5" />
          </button>
          {open
            ? createPortal(
            <div className="fixed inset-0 z-[80]">
              <button
                type="button"
                aria-label="Close menu"
                className="absolute inset-0 bg-black/40"
                onClick={() => setOpen(false)}
              />
              <div
                id="site-menu"
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                className="absolute inset-y-0 right-0 flex w-[min(100%-3rem,24rem)] flex-col border-l border-[rgba(255,255,255,0.14)] bg-[#111420] shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-border p-4">
                  <div>
                    <BrandLogo variant="lockup" alt="Boostersforyou" className="h-8 w-auto" />
                    <p className="mt-2 text-sm text-muted-foreground">The Boostersforyou team</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                    className="grid size-10 place-items-center rounded-xl border border-border"
                  >
                    <X className="pointer-events-none size-5" />
                  </button>
                </div>
                <nav className="flex flex-col p-2" aria-label="Primary">
                  <Link
                    href={user?.seller ? "/seller" : "/become-a-seller"}
                    onClick={() => setOpen(false)}
                    className="rounded-xl px-3 py-3 text-base font-bold text-[#c4b5fd] hover:bg-white/5"
                  >
                    {user?.seller ? "Seller Desk" : "Become a Seller"}
                  </Link>
                  {user ? (
                    <Link href="/messages" onClick={() => setOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-3 text-base font-medium hover:bg-white/5">
                      Messages
                      <UnreadBadge count={unread} />
                    </Link>
                  ) : null}
                  {links.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="rounded-xl px-3 py-3 text-base font-medium hover:bg-white/5"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>
            </div>,
            document.body,
          )
            : null}
        </div>
      </div>
      {searchOpen ? (
        <div className="border-t border-white/10 px-4 py-3 md:hidden">
          <SiteSearch autoFocus onNavigate={() => setSearchOpen(false)} />
        </div>
      ) : null}
    </header>
  );
}
