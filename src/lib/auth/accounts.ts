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
  email_verified_at: string | Date | null;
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
    `SELECT id, email, password_hash, google_sub, apple_sub, email_verified_at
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
          `SELECT id, email, password_hash, google_sub, apple_sub, email_verified_at
           FROM users WHERE google_sub = $1`,
          [sub]
        )
      : await sql<UserRow>(
          `SELECT id, email, password_hash, google_sub, apple_sub, email_verified_at
           FROM users WHERE apple_sub = $1`,
          [sub]
        );
  return rows[0] ?? null;
}

const VERIFY_MS = 30 * 60 * 1000;

export async function beginPasswordSignup(input: {
  email: string;
  passwordHash: string;
  role: AccountRole;
}): Promise<{ deliver: "link"; token: string } | { deliver: "notice" } | { deliver: "silent" }> {
  const existing = await findUserByEmail(input.email);
  if (existing?.email_verified_at) return { deliver: "notice" };

  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + VERIFY_MS).toISOString();
  const rows = await sql<{ email: string }>(
    `INSERT INTO pending_signups (email, role, password_hash, token_hash, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO UPDATE
       SET role = EXCLUDED.role,
           password_hash = EXCLUDED.password_hash,
           token_hash = EXCLUDED.token_hash,
           expires_at = EXCLUDED.expires_at
       WHERE pending_signups.expires_at <= NOW()
     RETURNING email`,
    [input.email, input.role, input.passwordHash, hashToken(token), expires]
  );
  if (!rows[0]) return { deliver: "silent" };
  return { deliver: "link", token };
}

/** Sans envoi d'e-mail : le compte n'est pas vérifié, l'adresse pourra être reprise par le lien. */
export async function openLocalPasswordAccount(input: {
  email: string;
  passwordHash: string;
  role: AccountRole;
}): Promise<{ token: string; userId: string } | null> {
  const existing = await findUserByEmail(input.email);
  if (existing) return null;
  const userId = randomUUID();
  try {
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
  } catch (error) {
    if (isUniqueViolation(error)) return null;
    throw error;
  }
}

export async function pendingSignupOpen(raw: string): Promise<boolean> {
  if (!raw || raw.length < 20 || raw.length > 200) return false;
  const rows = await sql<{ email: string }>(
    `SELECT email FROM pending_signups WHERE token_hash = $1 AND expires_at > NOW()`,
    [hashToken(raw)]
  );
  return Boolean(rows[0]);
}

/** Le mot de passe est celui choisi sur la page de confirmation, pas celui du formulaire d'inscription. */
export async function completeSignupFromLink(input: {
  rawToken: string;
  passwordHash: string;
}): Promise<{ token: string; userId: string } | null> {
  if (!input.rawToken || input.rawToken.length < 20 || input.rawToken.length > 200) return null;
  const userId = randomUUID();
  try {
    return await withTransaction(async (query) => {
      const pendingRows = await query<{ email: string; role: string }>(
        `SELECT email, role FROM pending_signups
         WHERE token_hash = $1 AND expires_at > NOW()`,
        [hashToken(input.rawToken)]
      );
      const pending = pendingRows[0];
      if (!pending || (pending.role !== "consumer" && pending.role !== "provider")) return null;
      const existing = await query<{ id: string; email_verified_at: string | Date | null }>(
        `SELECT id, email_verified_at FROM users WHERE email = $1`,
        [pending.email]
      );
      const current = existing[0];
      if (current?.email_verified_at) {
        await query(`DELETE FROM pending_signups WHERE email = $1`, [pending.email]);
        return null;
      }
      let accountId: string = userId;
      if (current) {
        const updated = await query<{ id: string }>(
          `UPDATE users
           SET password_hash = $2, email_verified_at = NOW()
           WHERE id = $1 AND email_verified_at IS NULL
           RETURNING id`,
          [current.id, input.passwordHash]
        );
        if (!updated[0]) return null;
        accountId = current.id;
        await query(`DELETE FROM sessions WHERE user_id = $1`, [accountId]);
      } else {
        await query(
          `INSERT INTO users (id, email, password_hash, email_verified_at)
           VALUES ($1, $2, $3, NOW())`,
          [accountId, pending.email, input.passwordHash]
        );
        await query(`SELECT set_config('app.user_id', $1, true)`, [accountId]);
        await query(
          `INSERT INTO profiles (id, email, role) VALUES ($1, $2, $3)`,
          [accountId, pending.email, pending.role]
        );
      }
      await query(`DELETE FROM pending_signups WHERE email = $1`, [pending.email]);
      const token = await insertSession(query, accountId);
      return { token, userId: accountId };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return null;
    throw error;
  }
}

export async function authenticatePassword(
  email: string,
  password: string
): Promise<{ token: string; userId: string } | { error: "invalid" }> {
  const user = await findUserByEmail(email);
  if (!user?.password_hash) {
    await verifyPassword(password, null);
    return { error: "invalid" };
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
  emailVerified: boolean;
  role: AccountRole | null;
}): Promise<
  { token: string; userId: string } | { error: "email" | "role" | "conflict" }
> {
  const bySub = await findUserBySub(input.provider, input.sub);
  if (bySub) {
    const token = await openSession(bySub.id);
    return { token, userId: bySub.id };
  }

  if (!input.emailVerified) return { error: "email" };

  const email = input.email?.trim().toLowerCase() ?? "";
  if (!email || !email.includes("@")) return { error: "email" };

  const byEmail = await findUserByEmail(email);
  if (byEmail) {
    const current = input.provider === "google" ? byEmail.google_sub : byEmail.apple_sub;
    if (current && current !== input.sub) return { error: "conflict" };
    if (!byEmail.email_verified_at) {
      await sql(`DELETE FROM sessions WHERE user_id = $1`, [byEmail.id]);
      await sql(`DELETE FROM pending_signups WHERE email = $1`, [email]);
      if (input.provider === "google") {
        await sql(
          `UPDATE users
           SET google_sub = $2, password_hash = NULL, email_verified_at = NOW()
           WHERE id = $1 AND email_verified_at IS NULL`,
          [byEmail.id, input.sub]
        );
      } else {
        await sql(
          `UPDATE users
           SET apple_sub = $2, password_hash = NULL, email_verified_at = NOW()
           WHERE id = $1 AND email_verified_at IS NULL`,
          [byEmail.id, input.sub]
        );
      }
    } else if (!current) {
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
          `INSERT INTO users (id, email, google_sub, email_verified_at)
           VALUES ($1, $2, $3, NOW())`,
          [userId, email, input.sub]
        );
      } else {
        await query(
          `INSERT INTO users (id, email, apple_sub, email_verified_at)
           VALUES ($1, $2, $3, NOW())`,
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
