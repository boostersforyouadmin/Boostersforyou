import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";

import { databaseUrl } from "@/lib/marketplace-db";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  discord: string;
  game: string;
  service: string;
  currentRank: string;
  goal: string;
  server: string;
  mode: string;
  notes: string;
  status: "new" | "read" | "closed";
  createdAt: string;
};

const file = path.join(process.cwd(), "data", "enquiries.json");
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
      CREATE TABLE IF NOT EXISTS contact_enquiries (
        id text PRIMARY KEY,
        name text NOT NULL,
        email text NOT NULL,
        discord text,
        game text NOT NULL,
        service text NOT NULL,
        current_rank text NOT NULL,
        goal text NOT NULL,
        server text NOT NULL,
        mode text NOT NULL,
        notes text,
        status text NOT NULL DEFAULT 'new',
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

export function validateEnquiry(input: Partial<Enquiry>) {
  const name = (input.name ?? "").trim();
  const email = (input.email ?? "").trim().toLowerCase();
  const game = (input.game ?? "").trim();
  const service = (input.service ?? "").trim();
  const currentRank = (input.currentRank ?? "").trim();
  const goal = (input.goal ?? "").trim();
  const server = (input.server ?? "").trim();
  const mode = (input.mode ?? "").trim();
  if (name.length < 2) return { ok: false as const, error: "Enter the name we should reply to." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false as const, error: "Enter a valid email." };
  if (!game || !service || !currentRank || !goal || !server || !mode) return { ok: false as const, error: "Fill in the game, service, rank, goal, server, and mode." };
  const enquiry: Enquiry = {
    id: randomBytes(12).toString("hex"),
    name,
    email,
    discord: (input.discord ?? "").trim(),
    game,
    service,
    currentRank,
    goal,
    server,
    mode,
    notes: (input.notes ?? "").trim(),
    status: "new",
    createdAt: new Date().toISOString(),
  };
  return { ok: true as const, enquiry };
}

export async function saveEnquiry(enquiry: Enquiry) {
  if (!databaseUrl()) {
    mkdirSync(path.dirname(file), { recursive: true });
    const rows = readRows();
    rows.unshift(enquiry);
    writeFileSync(file, JSON.stringify(rows));
    return enquiry;
  }
  await ensureSchema();
  await sqlClient()`
    INSERT INTO contact_enquiries (id, name, email, discord, game, service, current_rank, goal, server, mode, notes, status, created_at)
    VALUES (${enquiry.id}, ${enquiry.name}, ${enquiry.email}, ${enquiry.discord}, ${enquiry.game}, ${enquiry.service}, ${enquiry.currentRank}, ${enquiry.goal}, ${enquiry.server}, ${enquiry.mode}, ${enquiry.notes}, ${enquiry.status}, ${enquiry.createdAt})
  `;
  return enquiry;
}

function readRows(): Enquiry[] {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Enquiry[];
  } catch {
    return [];
  }
}

export async function listEnquiries() {
  if (!databaseUrl()) return readRows();
  await ensureSchema();
  const rows = await sqlClient()`
    SELECT id, name, email, discord, game, service, current_rank, goal, server, mode, notes, status, created_at
    FROM contact_enquiries ORDER BY created_at DESC
  `;
  return (rows as Array<Record<string, string>>).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    discord: row.discord ?? "",
    game: row.game,
    service: row.service,
    currentRank: row.current_rank,
    goal: row.goal,
    server: row.server,
    mode: row.mode,
    notes: row.notes ?? "",
    status: row.status as Enquiry["status"],
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function setEnquiryStatus(id: string, status: Enquiry["status"]) {
  if (!databaseUrl()) {
    const rows = readRows().map((row) => (row.id === id ? { ...row, status } : row));
    writeFileSync(file, JSON.stringify(rows));
    return;
  }
  await ensureSchema();
  await sqlClient()`UPDATE contact_enquiries SET status = ${status} WHERE id = ${id}`;
}

export async function notifyEnquiry(enquiry: Enquiry) {
  const key = process.env.RESEND_API_KEY?.trim();
  const to = process.env.CONTACT_NOTIFY_EMAIL?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim();
  if (!key || !to || !from) return;
  const text = [`${enquiry.name} <${enquiry.email}>`, enquiry.discord ? `Discord: ${enquiry.discord}` : "", `${enquiry.game} · ${enquiry.service}`, `${enquiry.currentRank} → ${enquiry.goal}`, `${enquiry.server} · ${enquiry.mode}`, enquiry.notes].filter(Boolean).join("\n");
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: `Quote request: ${enquiry.game}`, text }),
    });
  } catch {
    // The enquiry is already saved. A missing mail provider must not undo that.
  }
}
