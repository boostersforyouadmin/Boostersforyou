import { cookies } from "next/headers";
import { connection } from "next/server";
import { NextResponse } from "next/server";

import { oauthStateCookie, finishOAuth } from "@/lib/oauth";
import { sessionCookieName, sessionCookieOptions, sessionDays } from "@/lib/account-auth";
import { siteOrigin } from "@/lib/stripe";

type RouteContext = { params: Promise<{ provider: string }> };

export async function GET(request: Request, context: RouteContext) {
  await connection();
  const { provider } = await context.params;
  const origin = siteOrigin();
  if (provider !== "google" && provider !== "discord") return NextResponse.redirect(`${origin}/sign-in`);
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const jar = await cookies();
  const expected = jar.get(oauthStateCookie)?.value;
  jar.set(oauthStateCookie, "", { ...sessionCookieOptions(0), maxAge: 0 });
  if (!code || !state || state !== expected) return NextResponse.redirect(`${origin}/sign-in`);
  const result = await finishOAuth(provider, code);
  if (!result.ok) return NextResponse.redirect(`${origin}/sign-in`);
  const next = jar.get("bfy_oauth_next")?.value ?? "";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/account/orders";
  const response = NextResponse.redirect(`${origin}${safeNext}`);
  response.cookies.set(sessionCookieName(), result.token, sessionCookieOptions(sessionDays * 24 * 60 * 60));
  response.cookies.set("bfy_oauth_next", "", { ...sessionCookieOptions(0), maxAge: 0 });
  return response;
}
