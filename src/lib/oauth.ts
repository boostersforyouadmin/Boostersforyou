import { randomBytes } from "node:crypto";

import { oauthProviders, upsertOAuthAccount } from "@/lib/account-auth";
import { siteOrigin } from "@/lib/stripe";

export const oauthStateCookie = "bfy_oauth_state";

export function oauthStart(provider: "google" | "discord") {
  const providers = oauthProviders();
  if (!providers[provider]) return null;
  const state = randomBytes(16).toString("hex");
  const redirectUri = `${siteOrigin()}/api/auth/${provider}/callback`;
  if (provider === "google") {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID ?? "");
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    return { url: url.toString(), state };
  }
  const url = new URL("https://discord.com/api/oauth2/authorize");
  url.searchParams.set("client_id", process.env.DISCORD_CLIENT_ID ?? "");
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "identify email");
  url.searchParams.set("state", state);
  return { url: url.toString(), state };
}

export async function finishOAuth(provider: "google" | "discord", code: string) {
  const redirectUri = `${siteOrigin()}/api/auth/${provider}/callback`;
  if (provider === "google") {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    const token = (await tokenResponse.json()) as { access_token?: string };
    if (!token.access_token) return { ok: false as const, error: "Google did not return an account." };
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { authorization: `Bearer ${token.access_token}` } });
    const profile = (await profileResponse.json()) as { email?: string; name?: string };
    return upsertOAuthAccount({ email: profile.email ?? "", name: profile.name ?? "", provider: "google" });
  }
  const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.DISCORD_CLIENT_ID ?? "",
      client_secret: process.env.DISCORD_CLIENT_SECRET ?? "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const token = (await tokenResponse.json()) as { access_token?: string };
  if (!token.access_token) return { ok: false as const, error: "Discord did not return an account." };
  const profileResponse = await fetch("https://discord.com/api/users/@me", { headers: { authorization: `Bearer ${token.access_token}` } });
  const profile = (await profileResponse.json()) as { email?: string; global_name?: string; username?: string };
  return upsertOAuthAccount({ email: profile.email ?? "", name: profile.global_name || profile.username || "", provider: "discord" });
}
