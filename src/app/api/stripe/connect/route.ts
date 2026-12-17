import { connection } from "next/server";

import { listPayoutEvents } from "@/lib/seller-connect";
import { requireActor } from "@/lib/session-actor";
import { expressDashboardLink, processDuePayouts, startConnectOnboarding, syncConnectAccount } from "@/lib/stripe-checkout";

export async function POST(request: Request) {
  await connection();
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const email = actor.user.email;
  const body = (await request.json().catch(() => ({}))) as { action?: string };
  if (body.action === "history") {
    return Response.json({ payouts: await listPayoutEvents(email) });
  }
  if (body.action === "dashboard") {
    const result = await expressDashboardLink(email);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }
  if (body.action === "status") {
    await processDuePayouts().catch(() => undefined);
    const row = await syncConnectAccount(email);
    return Response.json({
      connect: row
        ? { chargesEnabled: row.chargesEnabled, payoutsEnabled: row.payoutsEnabled, detailsSubmitted: row.detailsSubmitted, ready: row.chargesEnabled && row.payoutsEnabled }
        : null,
      payouts: await listPayoutEvents(email),
    });
  }
  const result = await startConnectOnboarding(email);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ url: result.url });
}
