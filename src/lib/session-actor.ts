import { cookies } from "next/headers";

import { sessionCookieName, userFromToken, type AccountUser } from "@/lib/account-auth";
import { isAdminEmail } from "@/lib/marketplace-store";

export async function sessionActor(): Promise<AccountUser | null> {
  const jar = await cookies();
  return userFromToken(jar.get(sessionCookieName())?.value);
}

export async function requireActor(): Promise<{ ok: true; user: AccountUser } | { ok: false; status: 401; error: string }> {
  const user = await sessionActor();
  if (!user) return { ok: false, status: 401, error: "Sign in required." };
  return { ok: true, user };
}

export async function requireAdmin(): Promise<{ ok: true; user: AccountUser } | { ok: false; status: 401 | 403; error: string }> {
  const user = await sessionActor();
  if (!user) return { ok: false, status: 401, error: "Sign in required." };
  if (!isAdminEmail(user.email)) return { ok: false, status: 403, error: "Admin only." };
  return { ok: true, user };
}
