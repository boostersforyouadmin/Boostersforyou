import { cookies } from "next/headers";
import { connection } from "next/server";

import { sessionCookieName, sessionCookieOptions, sessionDays, signInWithPassword } from "@/lib/account-auth";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  const result = await signInWithPassword(body.email ?? "", body.password ?? "");
  if (!result.ok) return Response.json({ error: result.error }, { status: 401 });
  const jar = await cookies();
  jar.set(sessionCookieName(), result.token, sessionCookieOptions(sessionDays * 24 * 60 * 60));
  return Response.json({ user: result.user });
}
