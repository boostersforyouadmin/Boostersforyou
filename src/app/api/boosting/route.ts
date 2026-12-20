import { connection } from "next/server";

import { boosterDesk, claimBoostJob, completeBoostJob, openCheckoutBoostJob } from "@/lib/marketplace-store";
import { requireActor, sessionActor } from "@/lib/session-actor";

export async function GET(request: Request) {
  await connection();
  const actor = await sessionActor();
  if (!actor) return Response.json({ error: "Sign in required." }, { status: 401 });
  return Response.json(await boosterDesk(actor.email));
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as {
    action?: string;
    id?: string;
    orderId?: string;
    gameName?: string;
    summary?: string;
    priceUsd?: number;
    tipUsd?: number;
  };
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  if (body.action === "checkout") {
    const result = await openCheckoutBoostJob({
      orderId: typeof body.orderId === "string" ? body.orderId : "",
      gameName: typeof body.gameName === "string" ? body.gameName : "",
      summary: typeof body.summary === "string" ? body.summary : "",
      priceUsd: Number(body.priceUsd),
      tipUsd: body.tipUsd === undefined ? undefined : Number(body.tipUsd),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ job: { id: result.job.id, status: result.job.status } });
  }
  const email = actor.user.email;
  const id = typeof body.id === "string" ? body.id : "";
  const result = body.action === "complete" ? await completeBoostJob(email, id) : await claimBoostJob(email, id);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(await boosterDesk(email));
}
