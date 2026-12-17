import { cookies } from "next/headers";
import { connection } from "next/server";

import { deleteSession, sessionCookieName, sessionCookieOptions } from "@/lib/account-auth";

export async function POST() {
  await connection();
  const jar = await cookies();
  await deleteSession(jar.get(sessionCookieName())?.value);
  jar.set(sessionCookieName(), "", { ...sessionCookieOptions(0), maxAge: 0 });
  return Response.json({ ok: true });
}
