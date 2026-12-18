import { connection } from "next/server";

import { requireActor } from "@/lib/session-actor";
import { listThreads, openThread, readThread, sendThreadMessage, unreadCount } from "@/lib/seller-messages";

export async function GET(request: Request) {
  await connection();
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: 401 });
  const url = new URL(request.url);
  if (url.searchParams.get("view") === "unread") {
    return Response.json({ unread: await unreadCount(actor.user.id) });
  }
  const requested = url.searchParams.get("box");
  const box = requested === "buyer" || requested === "seller" ? requested : "all";
  const threadId = url.searchParams.get("thread") ?? "";
  if (threadId) {
    const result = await readThread(actor.user.id, threadId);
    if (result.status === 403) return Response.json({ error: "That conversation belongs to someone else." }, { status: 403 });
    if (result.status === 404) return Response.json({ error: "That conversation is not available." }, { status: 404 });
    return Response.json({ thread: result.thread });
  }
  const threads = await listThreads(actor.user.id, box);
  return Response.json({ threads, unread: threads.reduce((sum, thread) => sum + thread.unread, 0) });
}

export async function POST(request: Request) {
  await connection();
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    action?: string;
    sellerId?: string;
    listingKind?: string;
    listingId?: string;
    threadId?: string;
    body?: string;
  } | null;
  if (!body) return Response.json({ error: "Could not read that message." }, { status: 400 });
  if (body.action === "open") {
    const result = await openThread(actor.user, { sellerId: String(body.sellerId ?? ""), listingKind: body.listingKind, listingId: body.listingId });
    if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
    return Response.json({ thread: result.thread });
  }
  if (body.action === "send") {
    if (typeof body.body !== "string") return Response.json({ error: "Write a message." }, { status: 400 });
    const result = await sendThreadMessage(actor.user.id, String(body.threadId ?? ""), body.body, body.listingId);
    if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
    return Response.json({ thread: result.thread });
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
}
