import { cookies } from "next/headers";
import { connection } from "next/server";

import { createPasswordAccount, sessionCookieName, sessionCookieOptions, sessionDays } from "@/lib/account-auth";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as { name?: string; email?: string; password?: string };
  const result = await createPasswordAccount({ name: body.name ?? "", email: body.email ?? "", password: body.password ?? "" });
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  const jar = await cookies();
  jar.set(sessionCookieName(), result.token, sessionCookieOptions(sessionDays * 24 * 60 * 60));
  return Response.json({ user: result.user });
}
