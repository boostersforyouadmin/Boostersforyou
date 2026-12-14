import { connection } from "next/server";

import { isAdminEmail } from "@/lib/marketplace-store";
import { refundUntransferredOrder } from "@/lib/stripe-checkout";

export async function POST(request: Request) {
  await connection();
  const email = (request.headers.get("x-bfy-email") || "").trim().toLowerCase();
  if (!isAdminEmail(email)) return Response.json({ error: "Admin only." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { id?: string };
  const id = (body.id || "").trim();
  if (!id) return Response.json({ error: "Enter an order id." }, { status: 400 });
  const result = await refundUntransferredOrder(id);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true });
}
