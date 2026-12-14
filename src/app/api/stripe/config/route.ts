import { connection } from "next/server";

import { paymentConfig } from "@/lib/stripe-checkout";

export async function GET() {
  await connection();
  return Response.json(paymentConfig());
}
