import { connection } from "next/server";

import { listingMediaType, readListingPhoto } from "@/lib/listing-photos";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await context.params;
  const bytes = await readListingPhoto(id);
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": listingMediaType(bytes),
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
