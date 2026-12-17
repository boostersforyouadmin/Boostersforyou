import { connection } from "next/server";

import { sessionActor } from "@/lib/session-actor";
import { touchSellerPresence } from "@/lib/seller-presence";

export async function POST() {
  await connection();
  const actor = await sessionActor();
  if (!actor) return Response.json({ tracked: false });
  const email = actor.email;
  const result = await touchSellerPresence(email);
  return Response.json(result);
}
