import { connection } from "next/server";

import { saveListingPhoto } from "@/lib/listing-photos";
import { requireActor } from "@/lib/session-actor";

export async function POST(request: Request) {
  await connection();
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photo or video." }, { status: 400 });
  const saved = await saveListingPhoto(actor.user.email, file);
  if (!saved.ok) return Response.json({ error: saved.error }, { status: 400 });
  return Response.json({ url: saved.url });
}
