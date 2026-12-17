import { connection } from "next/server";

import { requireAdmin } from "@/lib/session-actor";
import { refundUntransferredOrder } from "@/lib/stripe-checkout";

export async function POST(request: Request) {
  await connection();
  const admin = await requireAdmin();
  if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });
  const body = (await request.json().catch(() => ({}))) as { id?: string };
  const id = (body.id || "").trim();
  if (!id) return Response.json({ error: "Enter an order id." }, { status: 400 });
  const result = await refundUntransferredOrder(id);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true });
}
