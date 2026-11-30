import { randomUUID } from "node:crypto";

import { neon } from "@neondatabase/serverless";

import { AGREEMENT_VERSION } from "@/lib/agreement";
import { games } from "@/lib/catalog";
import { databaseUrl, mutateStore } from "@/lib/marketplace-db";
import { grantStaffRoles, isAdminEmail, type StaffApplication, type StaffRole } from "@/lib/marketplace-store";

const roles: StaffRole[] = ["booster", "coach", "accounts", "currency"];
const gameSlugs = new Set(games.map((game) => game.slug));

export type StaffApplicationInput = {
  email: string;
  discord: string;
  country: string;
  ageConfirmed: boolean;
  roles: string[];
  games: string[];
  rankProof: string;
  screenshotUrl: string;
  region: string;
  availability: string;
  otherSites: string;
  agreed: boolean;
  signedName: string;
  signedIp: string;
};

let tableReady: Promise<void> | null = null;

function sqlClient() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return neon(url);
}

function ensureTable() {
  if (!databaseUrl()) return Promise.resolve();
  if (!tableReady) {
    const sql = sqlClient();
    tableReady = sql`
      CREATE TABLE IF NOT EXISTS applications (
        id text PRIMARY KEY,
        email text NOT NULL,
        status text NOT NULL,
        signed_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        reviewed_at timestamptz,
        data jsonb NOT NULL
      )
    `
      .then(() => sql`ALTER TABLE applications DROP COLUMN IF EXISTS why`)
      .then(() => sql`UPDATE applications SET data = data - 'why' WHERE data ? 'why'`)
      .then(() => undefined)
      .catch((error: unknown) => {
        tableReady = null;
        throw error;
      });
  }
  return tableReady;
}

function asRecord(row: { id: string; email: string; status: string; signed_at: string | Date; created_at: string | Date; reviewed_at: string | Date | null; data: StaffApplication | string }) {
  const data = typeof row.data === "string" ? (JSON.parse(row.data) as StaffApplication) : row.data;
  return {
    ...data,
    id: row.id,
    email: row.email,
    status: row.status as StaffApplication["status"],
    signedAt: new Date(row.signed_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : data.reviewedAt,
  } satisfies StaffApplication;
}

export function validateStaffApplication(input: StaffApplicationInput) {
  const email = input.email.trim().toLowerCase();
  const discord = input.discord.trim();
  const country = input.country.trim();
  const region = input.region.trim();
  const rankProof = input.rankProof.trim();
  const availability = input.availability.trim();
  const signedName = input.signedName.trim().replace(/\s+/g, " ");
  const chosenRoles = [...new Set(input.roles.filter((role): role is StaffRole => roles.includes(role as StaffRole)))];
  const chosenGames = [...new Set(input.games.map((slug) => slug.trim()).filter((slug) => gameSlugs.has(slug)))];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false as const, error: "Enter a valid email." };
  if (discord.length < 2) return { ok: false as const, error: "Discord username is required." };
  if (country.length < 2) return { ok: false as const, error: "Country is required." };
  if (!input.ageConfirmed) return { ok: false as const, error: "Confirm that you are 18 or older." };
  if (chosenRoles.length === 0) return { ok: false as const, error: "Choose at least one role." };
  if (chosenGames.length === 0) return { ok: false as const, error: "Choose at least one game." };
  if (rankProof.length < 8) return { ok: false as const, error: "Add your rank or proof of experience." };
  if (region.length < 2) return { ok: false as const, error: "Add your region or server." };
  if (availability.length < 1) return { ok: false as const, error: "Add how many hours a week you can work." };
  if (!input.agreed) return { ok: false as const, error: "Agree to the contractor agreement." };
  if (signedName.split(" ").length < 2 || signedName.length < 5) return { ok: false as const, error: "Type your full legal name as the signature." };
  const now = new Date().toISOString();
  const application: StaffApplication = {
    id: randomUUID(),
    email,
    discord,
    country,
    ageConfirmed: true,
    roles: chosenRoles,
    games: chosenGames,
    rankProof,
    screenshotUrl: input.screenshotUrl.trim(),
    region,
    availability,
    otherSites: input.otherSites.trim(),
    status: "pending",
    signedName,
    signedAt: now,
    signedIp: input.signedIp || "unknown",
    agreementVersion: AGREEMENT_VERSION,
    createdAt: now,
  };
  return { ok: true as const, application };
}

export async function submitStaffApplication(input: StaffApplicationInput) {
  const validated = validateStaffApplication(input);
  if (!validated.ok) return validated;
  const application = validated.application;
  await ensureTable();
  if (databaseUrl()) {
    const sql = sqlClient();
    await sql`
      INSERT INTO applications (id, email, status, signed_at, created_at, data)
      VALUES (
        ${application.id},
        ${application.email},
        ${application.status},
        ${application.signedAt},
        ${application.createdAt},
        ${JSON.stringify(application)}::jsonb
      )
    `;
  }
  await mutateStore((store) => {
    store.staffApplications ??= [];
    store.staffApplications.push(application);
    return application;
  });
  return { ok: true as const, application };
}

export async function listStaffApplications() {
  await ensureTable();
  if (databaseUrl()) {
    const sql = sqlClient();
    const rows = await sql`
      SELECT id, email, status, signed_at, created_at, reviewed_at, data
      FROM applications
      ORDER BY created_at DESC
    `;
    return rows.map((row) => asRecord(row as Parameters<typeof asRecord>[0]));
  }
  return mutateStore((store) => (store.staffApplications ?? []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

export async function reviewStaffApplication(id: string, status: "approved" | "rejected", actorEmail: string) {
  if (!isAdminEmail(actorEmail)) return { ok: false as const, error: "Admin only." };
  await ensureTable();
  const reviewedAt = new Date().toISOString();
  let fromDb: StaffApplication | null = null;
  if (databaseUrl()) {
    const sql = sqlClient();
    const rows = await sql`
      UPDATE applications
      SET status = ${status}, reviewed_at = ${reviewedAt}
      WHERE id = ${id}
      RETURNING id, email, status, signed_at, created_at, reviewed_at, data
    `;
    const row = rows[0] as Parameters<typeof asRecord>[0] | undefined;
    if (!row) return { ok: false as const, error: "Application not found." };
    fromDb = asRecord(row);
    fromDb.reviewedAt = reviewedAt;
  }
  return mutateStore((store) => {
    store.staffApplications ??= [];
    let application = store.staffApplications.find((item) => item.id === id);
    if (!application && fromDb) {
      application = fromDb;
      store.staffApplications.push(application);
    }
    if (!application) return { ok: false as const, error: "Application not found." };
    application.status = status;
    application.reviewedAt = reviewedAt;
    if (status === "approved") grantStaffRoles(store, application);
    return { ok: true as const, application };
  });
}
