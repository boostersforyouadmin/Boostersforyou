import { connection } from "next/server";

import { startConnectOnboarding, syncConnectAccount } from "@/lib/stripe-checkout";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as { action?: string };
  const email = (request.headers.get("x-bfy-email") || "").trim().toLowerCase();
  if (!email) return Response.json({ error: "Sign in as a seller first." }, { status: 401 });
  if (body.action === "status") {
    const row = await syncConnectAccount(email);
    return Response.json({
      connect: row
        ? { chargesEnabled: row.chargesEnabled, payoutsEnabled: row.payoutsEnabled, detailsSubmitted: row.detailsSubmitted, ready: row.chargesEnabled && row.payoutsEnabled }
        : null,
    });
  }
  const result = await startConnectOnboarding(email);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ url: result.url });
}
