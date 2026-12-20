import { connection } from "next/server";
import { NextResponse } from "next/server";

import { oauthStateCookie, oauthStart } from "@/lib/oauth";
import { sessionCookieOptions } from "@/lib/account-auth";

type RouteContext = { params: Promise<{ provider: string }> };

export async function GET(request: Request, context: RouteContext) {
  await connection();
  const { provider } = await context.params;
  if (provider !== "google" && provider !== "discord") return NextResponse.json({ error: "Unknown provider." }, { status: 404 });
  const start = oauthStart(provider);
  if (!start) return NextResponse.redirect(new URL("/sign-in", process.env.NEXT_PUBLIC_SITE_URL || "https://www.boostersforyou.com"));
  const response = NextResponse.redirect(start.url);
  response.cookies.set(oauthStateCookie, start.state, { ...sessionCookieOptions(600), maxAge: 600 });
  const next = new URL(request.url).searchParams.get("next") ?? "";
  if (next.startsWith("/") && !next.startsWith("//")) {
    response.cookies.set("bfy_oauth_next", next, { ...sessionCookieOptions(600), maxAge: 600 });
  }
  return response;
}
