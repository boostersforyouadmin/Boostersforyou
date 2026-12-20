import { connection } from "next/server";

import { sellerPublicId } from "@/lib/buyer-market";
import { followState, loadStorefrontByEmail, saveStorefront, saveStorefrontPhoto, setFollow } from "@/lib/seller-profile-store";
import { requireActor, sessionActor } from "@/lib/session-actor";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const actor = await sessionActor();
  if (url.searchParams.get("me") === "1") {
    if (!actor) return Response.json({ error: "Sign in required." }, { status: 401 });
    return Response.json({
      publicId: sellerPublicId(actor.email),
      storefront: await loadStorefrontByEmail(actor.email),
    });
  }
  const id = url.searchParams.get("id") ?? "";
  if (!id) return Response.json({ error: "Missing seller." }, { status: 400 });
  return Response.json(await followState(actor?.id ?? null, id));
}

export async function POST(request: Request) {
  await connection();
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    const kind = String(form?.get("kind") ?? "");
    if (!(file instanceof File)) return Response.json({ error: "Choose a photo." }, { status: 400 });
    if (kind !== "banner" && kind !== "avatar" && kind !== "showcase") return Response.json({ error: "Choose banner, avatar, or showcase." }, { status: 400 });
    const saved = await saveStorefrontPhoto(actor.user.email, kind, file);
    if (!saved.ok) return Response.json({ error: saved.error }, { status: 400 });
    return Response.json(saved);
  }
  const body = (await request.json().catch(() => null)) as {
    action?: string;
    sellerId?: string;
    follow?: boolean;
    bio?: string;
    languages?: string[];
    featuredListingIds?: string[];
  } | null;
  if (!body) return Response.json({ error: "Could not read that request." }, { status: 400 });
  if (body.action === "follow") {
    const result = await setFollow(actor.user.id, String(body.sellerId ?? ""), body.follow !== false);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json(result);
  }
  if (body.action === "save") {
    const saved = await saveStorefront(actor.user.email, {
      bio: body.bio,
      languages: Array.isArray(body.languages) ? body.languages : [],
      featuredListingIds: Array.isArray(body.featuredListingIds) ? body.featuredListingIds : [],
    });
    if (!saved.ok) return Response.json({ error: saved.error }, { status: 400 });
    return Response.json(saved);
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
}
