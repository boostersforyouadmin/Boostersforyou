import { cookies } from "next/headers";
import { connection } from "next/server";

import { markUserSeller, oauthProviders, sessionCookieName, userFromToken } from "@/lib/account-auth";
import { sellerAccountEnabled } from "@/lib/marketplace-store";

export async function GET() {
  await connection();
  const jar = await cookies();
  let user = await userFromToken(jar.get(sessionCookieName())?.value);
  if (user && !user.seller && (await sellerAccountEnabled(user.email))) {
    user = (await markUserSeller(user.email)) ?? { ...user, seller: true };
  }
  return Response.json({ user, providers: oauthProviders() });
}
