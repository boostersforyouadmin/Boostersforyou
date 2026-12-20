import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

import { neon } from "@neondatabase/serverless";

import { databaseUrl } from "@/lib/marketplace-db";

const scrypt = promisify(scryptCallback);
const cookieName = "bfy_session";
const sessionDays = 30;

export type AccountUser = {
  id: string;
  email: string;
  name: string;
  provider: "password" | "google" | "discord";
  seller: boolean;
};

type UserRow = AccountUser & { passwordHash: string | null };

let schemaReady: Promise<void> | null = null;
const usersFile = path.join(process.cwd(), "data", "users.json");
const sessionsFile = path.join(process.cwd(), "data", "sessions.json");

function sqlClient() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return neon(url);
}

function ensureSchema() {
  if (!databaseUrl()) return Promise.resolve();
  if (!schemaReady) {
    const sql = sqlClient();
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS users (
        id text PRIMARY KEY,
        email text NOT NULL UNIQUE,
        name text NOT NULL,
        password_hash text,
        provider text NOT NULL DEFAULT 'password',
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `
      .then(() =>
        sql`
          ALTER TABLE users ADD COLUMN IF NOT EXISTS seller boolean NOT NULL DEFAULT false
        `,
      )
      .then(() =>
        sql`
          CREATE TABLE IF NOT EXISTS sessions (
            id text PRIMARY KEY,
            user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash text NOT NULL UNIQUE,
            expires_at timestamptz NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now()
          )
        `,
      )
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function writeJson(file: string, value: unknown) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
}

export function sessionCookieName() {
  return cookieName;
}

export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 32)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  if (!stored?.startsWith("scrypt:")) return false;
  const [, salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = (await scrypt(password, salt, 32)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(expected, derived);
}

async function findUserByEmail(email: string): Promise<UserRow | null> {
  const normalized = email.trim().toLowerCase();
  if (!databaseUrl()) {
    return readJson<UserRow[]>(usersFile, []).find((user) => user.email === normalized) ?? null;
  }
  await ensureSchema();
  const rows = await sqlClient()`SELECT id, email, name, password_hash, provider, seller FROM users WHERE email = ${normalized}`;
  const row = rows[0] as { id: string; email: string; name: string; password_hash: string | null; provider: AccountUser["provider"]; seller: boolean } | undefined;
  if (!row) return null;
  return { id: row.id, email: row.email, name: row.name, provider: row.provider, seller: Boolean(row.seller), passwordHash: row.password_hash };
}

async function insertUser(user: UserRow) {
  if (!databaseUrl()) {
    const rows = readJson<UserRow[]>(usersFile, []);
    rows.push(user);
    writeJson(usersFile, rows);
    return;
  }
  await ensureSchema();
  await sqlClient()`
    INSERT INTO users (id, email, name, password_hash, provider, seller)
    VALUES (${user.id}, ${user.email}, ${user.name}, ${user.passwordHash}, ${user.provider}, ${Boolean(user.seller)})
  `;
}

export async function createPasswordAccount(input: { name: string; email: string; password: string }) {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (name.length < 2) return { ok: false as const, error: "Enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false as const, error: "Enter a valid email." };
  if (input.password.length < 8) return { ok: false as const, error: "Use a password of at least 8 characters." };
  if (await findUserByEmail(email)) return { ok: false as const, error: "An account with that email already exists." };
  const user: UserRow = {
    id: randomBytes(16).toString("hex"),
    email,
    name,
    provider: "password",
    seller: false,
    passwordHash: await hashPassword(input.password),
  };
  await insertUser(user);
  const session = await createSession(user.id);
  return { ok: true as const, user: publicUser(user), token: session };
}

export async function signInWithPassword(email: string, password: string) {
  const user = await findUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { ok: false as const, error: "Email or password is wrong." };
  }
  const token = await createSession(user.id);
  return { ok: true as const, user: publicUser(user), token };
}

export async function upsertOAuthAccount(input: { email: string; name: string; provider: "google" | "discord" }) {
  const email = input.email.trim().toLowerCase();
  if (!email) return { ok: false as const, error: "That account did not share an email." };
  const existing = await findUserByEmail(email);
  if (existing) {
    const token = await createSession(existing.id);
    return { ok: true as const, user: publicUser(existing), token };
  }
  const user: UserRow = {
    id: randomBytes(16).toString("hex"),
    email,
    name: input.name.trim() || email,
    provider: input.provider,
    seller: false,
    passwordHash: null,
  };
  await insertUser(user);
  const token = await createSession(user.id);
  return { ok: true as const, user: publicUser(user), token };
}

function publicUser(user: UserRow): AccountUser {
  return { id: user.id, email: user.email, name: user.name, provider: user.provider, seller: Boolean(user.seller) };
}

export async function accountByEmail(email: string): Promise<AccountUser | null> {
  const user = await findUserByEmail(email);
  return user ? publicUser(user) : null;
}

export async function accountById(id: string): Promise<AccountUser | null> {
  if (!id) return null;
  if (!databaseUrl()) {
    const user = readJson<UserRow[]>(usersFile, []).find((item) => item.id === id);
    return user ? publicUser(user) : null;
  }
  await ensureSchema();
  const rows = await sqlClient()`SELECT id, email, name, provider, seller FROM users WHERE id = ${id}`;
  const row = rows[0] as AccountUser | undefined;
  return row ? { ...row, seller: Boolean(row.seller) } : null;
}

export async function markUserSeller(email: string): Promise<AccountUser | null> {
  const normalized = email.trim().toLowerCase();
  if (!databaseUrl()) {
    const rows = readJson<UserRow[]>(usersFile, []);
    const user = rows.find((item) => item.email === normalized);
    if (!user) return null;
    user.seller = true;
    writeJson(usersFile, rows);
    return publicUser(user);
  }
  await ensureSchema();
  const rows = await sqlClient()`
    UPDATE users SET seller = true WHERE email = ${normalized}
    RETURNING id, email, name, provider, seller
  `;
  const row = rows[0] as AccountUser | undefined;
  return row ? { ...row, seller: true } : null;
}

async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const id = randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000).toISOString();
  const hash = tokenHash(token);
  if (!databaseUrl()) {
    const rows = readJson<Array<{ id: string; userId: string; tokenHash: string; expiresAt: string }>>(sessionsFile, []);
    rows.push({ id, userId, tokenHash: hash, expiresAt });
    writeJson(sessionsFile, rows);
    return token;
  }
  await ensureSchema();
  await sqlClient()`INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (${id}, ${userId}, ${hash}, ${expiresAt})`;
  return token;
}

export async function userFromToken(token: string | undefined): Promise<AccountUser | null> {
  if (!token) return null;
  const hash = tokenHash(token);
  if (!databaseUrl()) {
    const sessions = readJson<Array<{ userId: string; tokenHash: string; expiresAt: string }>>(sessionsFile, []);
    const session = sessions.find((item) => item.tokenHash === hash && Date.parse(item.expiresAt) > Date.now());
    if (!session) return null;
    const user = readJson<UserRow[]>(usersFile, []).find((item) => item.id === session.userId);
    return user ? publicUser(user) : null;
  }
  await ensureSchema();
  const rows = await sqlClient()`
    SELECT users.id, users.email, users.name, users.provider, users.seller
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ${hash} AND sessions.expires_at > now()
  `;
  const row = rows[0] as AccountUser | undefined;
  return row ?? null;
}

export async function deleteSession(token: string | undefined) {
  if (!token) return;
  const hash = tokenHash(token);
  if (!databaseUrl()) {
    const sessions = readJson<Array<{ tokenHash: string }>>(sessionsFile, []).filter((item) => item.tokenHash !== hash);
    writeJson(sessionsFile, sessions);
    return;
  }
  await ensureSchema();
  await sqlClient()`DELETE FROM sessions WHERE token_hash = ${hash}`;
}

export function oauthProviders() {
  return {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    discord: Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET),
  };
}

export { sessionDays };
