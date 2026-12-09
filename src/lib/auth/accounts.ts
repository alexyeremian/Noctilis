import { createHash, randomBytes, randomUUID } from "node:crypto";
import { asUser, sql, withTransaction, type SqlQuery } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import type {
  AccountRole,
  AudienceKind,
  Discipline,
  OrgSize,
  UsageFrequency,
  Viewer,
} from "@/lib/auth/types";

const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

type UserRow = {
  id: string;
  email: string;
  password_hash: string | null;
  google_sub: string | null;
  apple_sub: string | null;
};

type ProfileRow = {
  email: string;
  role: string;
  audience_kind: AudienceKind | null;
  usage_frequency: UsageFrequency | null;
  org_size: OrgSize | null;
  discipline: Discipline | null;
  onboarded_at: string | Date | null;
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: string }).code;
  if (code === "23505") return true;
  const message = error instanceof Error ? error.message : "";
  return /unique|duplicate/i.test(message);
}

function toViewer(row: ProfileRow): Viewer | null {
  if (row.role !== "consumer" && row.role !== "provider") return null;
  return {
    email: row.email,
    role: row.role,
    onboarded: row.onboarded_at != null,
    audienceKind: row.audience_kind,
    usageFrequency: row.usage_frequency,
    orgSize: row.org_size,
    discipline: row.discipline,
  };
}

async function insertSession(query: SqlQuery, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_MS).toISOString();
  await query(
    `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
    [hashToken(token), userId, expires]
  );
  return token;
}

async function openSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_MS).toISOString();
  await sql(
    `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
    [hashToken(token), userId, expires]
  );
  return token;
}

export async function readProfile(userId: string): Promise<Viewer | null> {
  const rows = await asUser(userId, (query) =>
    query<ProfileRow>(
      `SELECT email, role, audience_kind, usage_frequency, org_size, discipline, onboarded_at
       FROM profiles
       WHERE id = $1`,
      [userId]
    )
  );
  const row = rows[0];
  if (!row) return null;
  return toViewer(row);
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const rows = await sql<UserRow>(
    `SELECT id, email, password_hash, google_sub, apple_sub
     FROM users
     WHERE email = $1`,
    [email]
  );
  return rows[0] ?? null;
}

async function findUserBySub(
  provider: "google" | "apple",
  sub: string
): Promise<UserRow | null> {
  const rows =
    provider === "google"
      ? await sql<UserRow>(
          `SELECT id, email, password_hash, google_sub, apple_sub
           FROM users WHERE google_sub = $1`,
          [sub]
        )
      : await sql<UserRow>(
          `SELECT id, email, password_hash, google_sub, apple_sub
           FROM users WHERE apple_sub = $1`,
          [sub]
        );
  return rows[0] ?? null;
}

export async function registerWithPassword(input: {
  email: string;
  passwordHash: string;
  role: AccountRole;
}): Promise<{ token: string; userId: string }> {
  const userId = randomUUID();
  const token = await withTransaction(async (query) => {
    await query(
      `INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)`,
      [userId, input.email, input.passwordHash]
    );
    await query(`SELECT set_config('app.user_id', $1, true)`, [userId]);
    await query(
      `INSERT INTO profiles (id, email, role) VALUES ($1, $2, $3)`,
      [userId, input.email, input.role]
    );
    return insertSession(query, userId);
  });
  return { token, userId };
}

export async function authenticatePassword(
  email: string,
  password: string
): Promise<{ token: string; userId: string } | { error: "invalid" | "password" }> {
  const user = await findUserByEmail(email);
  if (!user) {
    await verifyPassword(password, null);
    return { error: "invalid" };
  }
  if (!user.password_hash) {
    await verifyPassword(password, null);
    return { error: "password" };
  }
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return { error: "invalid" };
  const token = await openSession(user.id);
  return { token, userId: user.id };
}

export async function establishOAuthAccount(input: {
  provider: "google" | "apple";
  sub: string;
  email: string | null;
  role: AccountRole | null;
}): Promise<
  { token: string; userId: string } | { error: "email" | "role" | "conflict" }
> {
  const bySub = await findUserBySub(input.provider, input.sub);
  if (bySub) {
    const token = await openSession(bySub.id);
    return { token, userId: bySub.id };
  }

  const email = input.email?.trim().toLowerCase() ?? "";
  if (!email || !email.includes("@")) return { error: "email" };

  const byEmail = await findUserByEmail(email);
  if (byEmail) {
    const current = input.provider === "google" ? byEmail.google_sub : byEmail.apple_sub;
    if (current && current !== input.sub) return { error: "conflict" };
    if (!current) {
      if (input.provider === "google") {
        await sql(
          `UPDATE users SET google_sub = $2 WHERE id = $1 AND google_sub IS NULL`,
          [byEmail.id, input.sub]
        );
      } else {
        await sql(
          `UPDATE users SET apple_sub = $2 WHERE id = $1 AND apple_sub IS NULL`,
          [byEmail.id, input.sub]
        );
      }
    }
    const token = await openSession(byEmail.id);
    return { token, userId: byEmail.id };
  }

  if (!input.role) return { error: "role" };
  const role = input.role;
  const userId = randomUUID();

  try {
    const token = await withTransaction(async (query) => {
      if (input.provider === "google") {
        await query(
          `INSERT INTO users (id, email, google_sub) VALUES ($1, $2, $3)`,
          [userId, email, input.sub]
        );
      } else {
        await query(
          `INSERT INTO users (id, email, apple_sub) VALUES ($1, $2, $3)`,
          [userId, email, input.sub]
        );
      }
      await query(`SELECT set_config('app.user_id', $1, true)`, [userId]);
      await query(
        `INSERT INTO profiles (id, email, role) VALUES ($1, $2, $3)`,
        [userId, email, role]
      );
      return insertSession(query, userId);
    });
    return { token, userId };
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "conflict" };
    throw error;
  }
}

export async function completeOnboarding(
  userId: string,
  answers:
    | { role: "consumer"; audienceKind: AudienceKind; usageFrequency: UsageFrequency }
    | { role: "provider"; orgSize: OrgSize; discipline: Discipline }
): Promise<boolean> {
  const rows = await asUser(userId, (query) => {
    if (answers.role === "consumer") {
      return query<{ id: string }>(
        `UPDATE profiles
         SET audience_kind = $2,
             usage_frequency = $3,
             org_size = NULL,
             discipline = NULL,
             onboarded_at = NOW()
         WHERE id = $1 AND role = 'consumer' AND onboarded_at IS NULL
         RETURNING id`,
        [userId, answers.audienceKind, answers.usageFrequency]
      );
    }
    return query<{ id: string }>(
      `UPDATE profiles
       SET org_size = $2,
           discipline = $3,
           audience_kind = NULL,
           usage_frequency = NULL,
           onboarded_at = NOW()
       WHERE id = $1 AND role = 'provider' AND onboarded_at IS NULL
       RETURNING id`,
      [userId, answers.orgSize, answers.discipline]
    );
  });
  return rows.length > 0;
}

export async function revokeToken(token: string): Promise<void> {
  await sql(`DELETE FROM sessions WHERE token_hash = $1`, [hashToken(token)]);
}
