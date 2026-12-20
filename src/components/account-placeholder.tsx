"use client";

import { AccountShell } from "@/components/account-shell";
import { useAuth } from "@/lib/auth";

export function AccountPlaceholder({
  title,
  body,
  showProfile,
}: {
  title: string;
  body: string;
  showProfile?: boolean;
}) {
  const { user } = useAuth();
  return (
    <AccountShell>
      <p className="text-xs font-semibold tracking-[0.16em] text-[#c4b5fd] uppercase">Account</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white">{title}</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[#c5ced6]">{body}</p>
      {showProfile && user ? (
        <dl className="mt-6 max-w-md space-y-2 rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.045)] p-4 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[#c5ced6]">Name</dt>
            <dd className="font-semibold text-white">{user.name}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#c5ced6]">Email</dt>
            <dd className="font-semibold text-white">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#c5ced6]">Sign-in</dt>
            <dd className="font-semibold text-white">{user.provider}</dd>
          </div>
        </dl>
      ) : null}
    </AccountShell>
  );
}
