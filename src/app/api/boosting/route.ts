import { connection } from "next/server";

import { boosterDesk, claimBoostJob, completeBoostJob, openCheckoutBoostJob } from "@/lib/marketplace-store";

function emailOf(request: Request) {
  return (request.headers.get("x-bfy-email") || "").trim().toLowerCase();
}

export async function GET(request: Request) {
  await connection();
  return Response.json(await boosterDesk(emailOf(request)));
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
  const email = emailOf(request);
  if (!email) return Response.json({ error: "Sign in first." }, { status: 401 });
  const id = typeof body.id === "string" ? body.id : "";
  const result = body.action === "complete" ? await completeBoostJob(email, id) : await claimBoostJob(email, id);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(await boosterDesk(email));
}
