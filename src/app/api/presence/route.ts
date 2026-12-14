import { connection } from "next/server";

import { touchSellerPresence } from "@/lib/seller-presence";

export async function POST(request: Request) {
  await connection();
  const email = (request.headers.get("x-bfy-email") || "").trim().toLowerCase();
  if (!email) return Response.json({ tracked: false });
  const result = await touchSellerPresence(email);
  return Response.json(result);
}
