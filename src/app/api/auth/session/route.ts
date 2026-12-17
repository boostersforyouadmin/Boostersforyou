import { cookies } from "next/headers";
import { connection } from "next/server";

import { oauthProviders, sessionCookieName, userFromToken } from "@/lib/account-auth";

export async function GET() {
  await connection();
  const jar = await cookies();
  const user = await userFromToken(jar.get(sessionCookieName())?.value);
  return Response.json({ user, providers: oauthProviders() });
}
