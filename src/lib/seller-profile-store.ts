import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";
import sharp from "sharp";

import { accountByEmail, accountById } from "@/lib/account-auth";
import { sellerPublicId } from "@/lib/buyer-market";
import { databaseUrl } from "@/lib/marketplace-db";

export type SellerStorefront = {
  bio: string | null;
  languages: string[];
  bannerUrl: string | null;
  avatarUrl: string | null;
  showcaseUrl: string | null;
  featuredListingIds: string[];
  followerCount: number;
};

type ProfileRow = {
  userId: string;
  email: string;
  bio: string | null;
  languages: string | null;
  bannerPhotoId: string | null;
  avatarPhotoId: string | null;
  showcasePhotoId: string | null;
  featuredListingIds: string | null;
};

type FileDb = {
  profiles: ProfileRow[];
  follows: { followerId: string; sellerUserId: string }[];
};

const file = path.join(process.cwd(), "data", "seller-profiles.json");
const photoDir = path.join(process.cwd(), "data", "seller-profile-photos");
let schemaReady: Promise<void> | null = null;

function sqlClient() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return neon(url);
}

function emptyStorefront(): SellerStorefront {
  return { bio: null, languages: [], bannerUrl: null, avatarUrl: null, showcaseUrl: null, featuredListingIds: [], followerCount: 0 };
}

function photoUrl(id: string | null | undefined) {
  return id ? `/api/seller-profile/photos/${id}` : null;
}

function parseList(value: string | null | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function ensureSchema() {
  if (!databaseUrl()) return Promise.resolve();
  if (!schemaReady) {
    const sql = sqlClient();
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS seller_profiles (
        user_id text PRIMARY KEY,
        bio text,
        languages text,
        banner_photo_id text,
        avatar_photo_id text,
        showcase_photo_id text,
        featured_listing_ids text,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `
      .then(() => sql`ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS bio text`)
      .then(() => sql`ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS languages text`)
      .then(() => sql`ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS banner_photo_id text`)
      .then(() => sql`ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS avatar_photo_id text`)
      .then(() => sql`ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS showcase_photo_id text`)
      .then(() => sql`ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS featured_listing_ids text`)
      .then(
        () => sql`
          CREATE TABLE IF NOT EXISTS seller_profile_photos (
            id text PRIMARY KEY,
            seller_email text NOT NULL,
            kind text,
            data text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now()
          )
        `,
      )
      .then(() => sql`ALTER TABLE seller_profile_photos ADD COLUMN IF NOT EXISTS kind text`)
      .then(
        () => sql`
          CREATE TABLE IF NOT EXISTS seller_follows (
            follower_id text NOT NULL,
            seller_user_id text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (follower_id, seller_user_id)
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

function readFile(): FileDb {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<FileDb>;
    return { profiles: parsed.profiles ?? [], follows: parsed.follows ?? [] };
  } catch {
    return { profiles: [], follows: [] };
  }
}

function writeFile(db: FileDb) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(db, null, 2));
}

function toStorefront(row: ProfileRow | null, followerCount: number): SellerStorefront {
  if (!row) return { ...emptyStorefront(), followerCount };
  return {
    bio: row.bio,
    languages: parseList(row.languages),
    bannerUrl: photoUrl(row.bannerPhotoId),
    avatarUrl: photoUrl(row.avatarPhotoId),
    showcaseUrl: photoUrl(row.showcasePhotoId),
    featuredListingIds: parseList(row.featuredListingIds),
    followerCount,
  };
}

async function profileByUserId(userId: string): Promise<ProfileRow | null> {
  if (!databaseUrl()) return readFile().profiles.find((item) => item.userId === userId) ?? null;
  await ensureSchema();
  const rows = (await sqlClient()`
    SELECT user_id, bio, languages, banner_photo_id, avatar_photo_id, showcase_photo_id, featured_listing_ids
    FROM seller_profiles WHERE user_id = ${userId}
  `) as Array<Record<string, string | null>>;
  const row = rows[0];
  if (!row) return null;
  const user = await accountById(userId);
  return {
    userId,
    email: user?.email ?? "",
    bio: row.bio,
    languages: row.languages,
    bannerPhotoId: row.banner_photo_id,
    avatarPhotoId: row.avatar_photo_id,
    showcasePhotoId: row.showcase_photo_id,
    featuredListingIds: row.featured_listing_ids,
  };
}

async function followerCount(sellerUserId: string) {
  if (!databaseUrl()) return readFile().follows.filter((item) => item.sellerUserId === sellerUserId).length;
  await ensureSchema();
  const rows = (await sqlClient()`SELECT count(*)::int AS count FROM seller_follows WHERE seller_user_id = ${sellerUserId}`) as Array<{ count: number }>;
  return Number(rows[0]?.count ?? 0);
}

export async function loadStorefrontByEmail(email: string): Promise<SellerStorefront> {
  const user = await accountByEmail(email);
  if (!user) return emptyStorefront();
  const [row, followers] = await Promise.all([profileByUserId(user.id), followerCount(user.id)]);
  return toStorefront(row, followers);
}

export async function loadStorefrontByPublicId(id: string): Promise<SellerStorefront> {
  const { withStore } = await import("@/lib/marketplace-store");
  const email = await withStore((store) => {
    const emails = new Set<string>();
    for (const application of store.applications) emails.add(application.email);
    for (const listing of store.listings) emails.add(listing.sellerEmail);
    for (const listing of store.accountListings ?? []) emails.add(listing.sellerEmail);
    for (const listing of store.coachingListings ?? []) emails.add(listing.sellerEmail);
    for (const listing of store.boostListings ?? []) emails.add(listing.sellerEmail);
    return [...emails].find((item) => sellerPublicId(item) === id) ?? null;
  });
  return email ? loadStorefrontByEmail(email) : emptyStorefront();
}

export async function saveStorefront(email: string, input: { bio?: string; languages?: string[]; featuredListingIds?: string[] }) {
  const user = await accountByEmail(email);
  if (!user) return { ok: false as const, error: "Sign in required." };
  const bio = (input.bio ?? "").trim().slice(0, 800) || null;
  const languages = (input.languages ?? []).map((item) => item.trim()).filter(Boolean).slice(0, 8).join(", ") || null;
  const featured = (input.featuredListingIds ?? []).map((item) => item.trim()).filter(Boolean).slice(0, 8).join(", ") || null;
  if (!databaseUrl()) {
    const db = readFile();
    const current = db.profiles.find((item) => item.userId === user.id);
    const next: ProfileRow = {
      userId: user.id,
      email: user.email,
      bio,
      languages,
      bannerPhotoId: current?.bannerPhotoId ?? null,
      avatarPhotoId: current?.avatarPhotoId ?? null,
      showcasePhotoId: current?.showcasePhotoId ?? null,
      featuredListingIds: featured,
    };
    db.profiles = [...db.profiles.filter((item) => item.userId !== user.id), next];
    writeFile(db);
    return { ok: true as const, storefront: await loadStorefrontByEmail(email) };
  }
  await ensureSchema();
  await sqlClient()`
    INSERT INTO seller_profiles (user_id, bio, languages, featured_listing_ids, updated_at)
    VALUES (${user.id}, ${bio}, ${languages}, ${featured}, now())
    ON CONFLICT (user_id) DO UPDATE SET
      bio = EXCLUDED.bio,
      languages = EXCLUDED.languages,
      featured_listing_ids = EXCLUDED.featured_listing_ids,
      updated_at = now()
  `;
  return { ok: true as const, storefront: await loadStorefrontByEmail(email) };
}

export async function saveStorefrontPhoto(email: string, kind: "banner" | "avatar" | "showcase", file: File) {
  const user = await accountByEmail(email);
  if (!user) return { ok: false as const, error: "Sign in required." };
  const type = file.type.toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return { ok: false as const, error: "Use a JPG, PNG, or WebP photo." };
  if (file.size > 2 * 1024 * 1024) return { ok: false as const, error: "Each photo must be under 2 MB." };
  const input = Buffer.from(await file.arrayBuffer());
  const width = kind === "avatar" ? 512 : kind === "showcase" ? 900 : 1600;
  let output: Buffer;
  try {
    output = await sharp(input).rotate().resize({ width, height: kind === "avatar" ? 512 : undefined, fit: kind === "avatar" ? "cover" : "inside", withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
  } catch {
    return { ok: false as const, error: "That photo could not be read." };
  }
  const id = randomBytes(12).toString("hex");
  const data = output.toString("base64");
  if (!databaseUrl()) {
    mkdirSync(photoDir, { recursive: true });
    writeFileSync(path.join(photoDir, `${id}.webp`), output);
    const db = readFile();
    const current = db.profiles.find((item) => item.userId === user.id) ?? {
      userId: user.id,
      email: user.email,
      bio: null,
      languages: null,
      bannerPhotoId: null,
      avatarPhotoId: null,
      showcasePhotoId: null,
      featuredListingIds: null,
    };
    if (kind === "banner") current.bannerPhotoId = id;
    if (kind === "avatar") current.avatarPhotoId = id;
    if (kind === "showcase") current.showcasePhotoId = id;
    db.profiles = [...db.profiles.filter((item) => item.userId !== user.id), current];
    writeFile(db);
    return { ok: true as const, url: photoUrl(id), storefront: await loadStorefrontByEmail(email) };
  }
  await ensureSchema();
  await sqlClient()`
    INSERT INTO seller_profile_photos (id, seller_email, kind, data)
    VALUES (${id}, ${email.trim().toLowerCase()}, ${kind}, ${data})
  `;
  const column = kind === "banner" ? "banner_photo_id" : kind === "avatar" ? "avatar_photo_id" : "showcase_photo_id";
  if (column === "banner_photo_id") {
    await sqlClient()`
      INSERT INTO seller_profiles (user_id, banner_photo_id, updated_at)
      VALUES (${user.id}, ${id}, now())
      ON CONFLICT (user_id) DO UPDATE SET banner_photo_id = EXCLUDED.banner_photo_id, updated_at = now()
    `;
  } else if (column === "avatar_photo_id") {
    await sqlClient()`
      INSERT INTO seller_profiles (user_id, avatar_photo_id, updated_at)
      VALUES (${user.id}, ${id}, now())
      ON CONFLICT (user_id) DO UPDATE SET avatar_photo_id = EXCLUDED.avatar_photo_id, updated_at = now()
    `;
  } else {
    await sqlClient()`
      INSERT INTO seller_profiles (user_id, showcase_photo_id, updated_at)
      VALUES (${user.id}, ${id}, now())
      ON CONFLICT (user_id) DO UPDATE SET showcase_photo_id = EXCLUDED.showcase_photo_id, updated_at = now()
    `;
  }
  return { ok: true as const, url: photoUrl(id), storefront: await loadStorefrontByEmail(email) };
}

export async function readStorefrontPhoto(id: string): Promise<Buffer | null> {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return null;
  if (!databaseUrl()) {
    try {
      return readFileSync(path.join(photoDir, `${id}.webp`));
    } catch {
      return null;
    }
  }
  await ensureSchema();
  const rows = await sqlClient()`SELECT data FROM seller_profile_photos WHERE id = ${id}`;
  const row = rows[0] as { data: string } | undefined;
  return row?.data ? Buffer.from(row.data, "base64") : null;
}

export async function followState(followerId: string | null, sellerPublic: string) {
  const storefrontEmail = await emailForPublicId(sellerPublic);
  const seller = storefrontEmail ? await accountByEmail(storefrontEmail) : null;
  if (!seller) return { following: false, followerCount: 0 };
  const count = await followerCount(seller.id);
  if (!followerId) return { following: false, followerCount: count };
  if (!databaseUrl()) {
    return { following: readFile().follows.some((item) => item.followerId === followerId && item.sellerUserId === seller.id), followerCount: count };
  }
  await ensureSchema();
  const rows = await sqlClient()`SELECT follower_id FROM seller_follows WHERE follower_id = ${followerId} AND seller_user_id = ${seller.id}`;
  return { following: rows.length > 0, followerCount: count };
}

export async function setFollow(followerId: string, sellerPublic: string, follow: boolean) {
  const email = await emailForPublicId(sellerPublic);
  const seller = email ? await accountByEmail(email) : null;
  if (!seller) return { ok: false as const, error: "That seller is not available." };
  if (seller.id === followerId) return { ok: false as const, error: "You cannot follow your own profile." };
  if (!databaseUrl()) {
    const db = readFile();
    db.follows = db.follows.filter((item) => !(item.followerId === followerId && item.sellerUserId === seller.id));
    if (follow) db.follows.push({ followerId, sellerUserId: seller.id });
    writeFile(db);
    return { ok: true as const, ...(await followState(followerId, sellerPublic)) };
  }
  await ensureSchema();
  if (follow) {
    await sqlClient()`
      INSERT INTO seller_follows (follower_id, seller_user_id)
      VALUES (${followerId}, ${seller.id})
      ON CONFLICT DO NOTHING
    `;
  } else {
    await sqlClient()`DELETE FROM seller_follows WHERE follower_id = ${followerId} AND seller_user_id = ${seller.id}`;
  }
  return { ok: true as const, ...(await followState(followerId, sellerPublic)) };
}

async function emailForPublicId(id: string) {
  const { withStore } = await import("@/lib/marketplace-store");
  return withStore((store) => {
    const emails = new Set<string>();
    for (const application of store.applications) emails.add(application.email);
    for (const listing of store.listings) emails.add(listing.sellerEmail);
    for (const listing of store.accountListings ?? []) emails.add(listing.sellerEmail);
    for (const listing of store.coachingListings ?? []) emails.add(listing.sellerEmail);
    for (const listing of store.boostListings ?? []) emails.add(listing.sellerEmail);
    return [...emails].find((item) => sellerPublicId(item) === id) ?? null;
  });
}
