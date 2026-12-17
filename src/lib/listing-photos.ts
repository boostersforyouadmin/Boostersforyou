import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";
import sharp from "sharp";

import { databaseUrl } from "@/lib/marketplace-db";

const dir = path.join(process.cwd(), "data", "listing-photos");
let schemaReady: Promise<void> | null = null;

function sqlClient() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return neon(url);
}

function ensureSchema() {
  if (!databaseUrl()) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = sqlClient()`
      CREATE TABLE IF NOT EXISTS listing_photos (
        id text PRIMARY KEY,
        seller_email text NOT NULL,
        data text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

export async function saveListingPhoto(email: string, file: File) {
  const type = file.type.toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
    return { ok: false as const, error: "Use a JPG, PNG, or WebP photo." };
  }
  if (file.size > 8 * 1024 * 1024) return { ok: false as const, error: "Each photo must be under 8 MB." };
  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  try {
    output = await sharp(input).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
  } catch {
    return { ok: false as const, error: "That photo could not be read." };
  }
  if (output.length > 700_000) return { ok: false as const, error: "That photo is still too large after resizing." };
  const id = randomBytes(12).toString("hex");
  const data = output.toString("base64");
  if (!databaseUrl()) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, `${id}.webp`), output);
    return { ok: true as const, url: `/api/listing-photos/${id}` };
  }
  await ensureSchema();
  await sqlClient()`
    INSERT INTO listing_photos (id, seller_email, data)
    VALUES (${id}, ${email.trim().toLowerCase()}, ${data})
  `;
  return { ok: true as const, url: `/api/listing-photos/${id}` };
}

export async function readListingPhoto(id: string): Promise<Buffer | null> {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return null;
  if (!databaseUrl()) {
    try {
      return readFileSync(path.join(dir, `${id}.webp`));
    } catch {
      return null;
    }
  }
  await ensureSchema();
  const rows = await sqlClient()`SELECT data FROM listing_photos WHERE id = ${id}`;
  const row = rows[0] as { data: string } | undefined;
  return row?.data ? Buffer.from(row.data, "base64") : null;
}
