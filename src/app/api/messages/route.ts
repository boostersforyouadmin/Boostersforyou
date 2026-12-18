import { connection } from "next/server";

import { requireActor } from "@/lib/session-actor";
import { listThreads, openThread, readThread, sendThreadMessage } from "@/lib/seller-messages";

export async function GET(request: Request) {
  await connection();
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const url = new URL(request.url);
  const box = url.searchParams.get("box") === "seller" ? "seller" : "buyer";
  const threadId = url.searchParams.get("thread") ?? "";
  if (threadId) {
    const thread = await readThread(actor.user.email, threadId, box);
    if (!thread) return Response.json({ error: "That conversation is not available." }, { status: 404 });
    return Response.json({ thread });
  }
  return Response.json({ threads: await listThreads(actor.user.email, box) });
}

export async function POST(request: Request) {
  await connection();
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const body = (await request.json().catch(() => null)) as { action?: string; sellerId?: string; listingKind?: string; listingId?: string; threadId?: string; body?: string } | null;
  if (!body) return Response.json({ error: "Could not read that message." }, { status: 400 });
  if (body.action === "open") {
    const result = await openThread(
      { email: actor.user.email, name: actor.user.name },
      { sellerId: String(body.sellerId ?? ""), listingKind: body.listingKind, listingId: body.listingId },
    );
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ thread: result.thread });
  }
  if (body.action === "send") {
    const result = await sendThreadMessage(actor.user.email, String(body.threadId ?? ""), String(body.body ?? ""));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ thread: result.thread });
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
}
