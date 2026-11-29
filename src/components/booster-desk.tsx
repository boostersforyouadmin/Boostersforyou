"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth";

export function BoosterDesk() {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) router.replace("/sign-in?next=/booster");
  }, [ready, user, router]);

  return (
    <article className="mx-auto w-full max-w-xl px-4 pt-8 pb-24">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#22d3ee] uppercase">Boosting</p>
      <h1 className="mt-2 text-4xl font-extrabold text-white">Booster dashboard</h1>
      {!ready || !user ? <p className="mt-6 text-sm text-[#c5ced6]">Loading…</p> : null}
      {user ? (
        <>
          <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
            Signed in as {user.name}. This desk is only available after you sign in.
          </p>
          <p className="mt-3 text-sm leading-6 text-[#c5ced6]">
            Applications are reviewed before you take orders.{" "}
            <Link href="/become-a-booster" className="font-bold text-[#22d3ee]">
              Become a booster
            </Link>
            .
          </p>
        </>
      ) : null}
    </article>
  );
}
