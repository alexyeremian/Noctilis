import crypto from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import type { BookingRecord, ContactRecord } from "@/lib/types";

type SqlRows = Record<string, unknown>;
export type SqlQuery = <T = SqlRows>(
  text: string,
  params?: unknown[]
) => Promise<T[]>;

const globalDb = globalThis as unknown as {
  noctilisPool?: pg.Pool;
  noctilisMigrated?: Promise<void>;
  noctilisLocal?: Promise<PGlite>;
};

function databaseUrl(): string {
  return process.env.DATABASE_URL?.trim() ?? "";
}

async function startLocalPglite(): Promise<PGlite> {
  const db = new PGlite(
    process.env.NODE_ENV === "production" ? undefined : ".pglite"
  );
  try {
    await db.exec(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())"
    );
    const done = new Set(
      (
        await db.query<{ name: string }>("select name from schema_migrations")
      ).rows.map((row) => row.name)
    );
    const migrationsDir = path.join(process.cwd(), "migrations");
    const files = (await readdir(migrationsDir).catch(() => []))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    for (const file of files.filter((name) => !done.has(name))) {
      const migrationSql = await readFile(path.join(migrationsDir, file), "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migrationSql);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

function getPool(): pg.Pool {
  const url = databaseUrl();
  globalDb.noctilisPool ??= new pg.Pool({ connectionString: url, max: 5 });
  return globalDb.noctilisPool;
}

/** Applique les fichiers SQL une fois le serveur lancé.
 *  Le build ne se connecte pas : Vercel faisait échouer `npm run build`
 *  en enchaînant les migrations alors que la base n'est prête qu'au runtime.
 */
function migratePostgres(pool: pg.Pool): Promise<void> {
  if (globalDb.noctilisMigrated) return globalDb.noctilisMigrated;
  const pending = (async () => {
    const client = await pool.connect();
    try {
      await client.query("select pg_advisory_lock(7272741)");
      await client.query(
        "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())"
      );
      const done = new Set(
        (
          await client.query<{ name: string }>("select name from schema_migrations")
        ).rows.map((row) => row.name)
      );
      const migrationsDir = path.join(process.cwd(), "migrations");
      const files = (await readdir(migrationsDir).catch(() => []))
        .filter((file) => file.endsWith(".sql"))
        .sort();
      for (const file of files) {
        if (done.has(file)) continue;
        const migrationSql = await readFile(path.join(migrationsDir, file), "utf8");
        await client.query("begin");
        try {
          await client.query(migrationSql);
          await client.query("insert into schema_migrations (name) values ($1)", [file]);
          await client.query("commit");
        } catch (error) {
          await client.query("rollback");
          throw error;
        }
      }
    } finally {
      await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
      client.release();
    }
  })().catch((error: unknown) => {
    globalDb.noctilisMigrated = undefined;
    console.error("migrate_failed");
    throw error;
  });
  globalDb.noctilisMigrated = pending;
  return pending;
}

async function postgres(): Promise<pg.Pool> {
  const pool = getPool();
  await migratePostgres(pool);
  return pool;
}

async function getLocal(): Promise<PGlite> {
  globalDb.noctilisLocal ??= startLocalPglite().catch((error: unknown) => {
    globalDb.noctilisLocal = undefined;
    throw error;
  });
  return globalDb.noctilisLocal;
}

export async function sql<T = SqlRows>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  if (databaseUrl() !== "") {
    const pool = await postgres();
    const result = await pool.query(text, params);
    return result.rows as T[];
  }
  const localDb = await getLocal();
  const result = await localDb.query<T>(text, params);
  return result.rows;
}

export async function withTransaction<T>(
  fn: (query: SqlQuery) => Promise<T>
): Promise<T> {
  if (databaseUrl() !== "") {
    const pool = await postgres();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const query: SqlQuery = async <T = SqlRows>(text: string, params: unknown[] = []) => {
        const result = await client.query(text, params);
        return result.rows as T[];
      };
      const value = await fn(query);
      await client.query("COMMIT");
      return value;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  const localDb = await getLocal();
  return localDb.transaction(async (tx) => {
    const query: SqlQuery = async <T = SqlRows>(text: string, params: unknown[] = []) => {
      const result = await tx.query<T>(text, params);
      return result.rows;
    };
    return fn(query);
  });
}

/** Exécute des requêtes profil sous l'identifiant RLS `app.user_id`. */
export async function asUser<T>(
  userId: string,
  fn: (query: SqlQuery) => Promise<T>
): Promise<T> {
  try {
    return await withTransaction(async (query) => {
      await query(`SELECT set_config('app.user_id', $1, true)`, [userId]);
      return fn(query);
    });
  } finally {
    await sql(`SELECT set_config('app.user_id', '', false)`).catch(() => undefined);
  }
}

function generateReference(prefix: "NOC" | "MSG"): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

export interface CreateBookingPayload {
  source: "booking_page" | "enterprise_page";
  fullName: string;
  companyName?: string | null;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  location: string;
  attendees: string;
  budgetRange: string;
  showSlug?: string | null;
  showTitle?: string | null;
  details?: string | null;
  estimatedDepositEur?: number | null;
}

export async function createBooking(
  payload: CreateBookingPayload
): Promise<BookingRecord> {
  const id = crypto.randomUUID();
  const reference = generateReference("NOC");
  const createdAt = new Date().toISOString();

  await sql(
    `INSERT INTO bookings (
      id, reference, source, full_name, company_name, email, phone,
      event_type, event_date, location, attendees, budget_range,
      show_slug, show_title, details, estimated_deposit_eur, status, created_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7,
      $8, $9, $10, $11, $12,
      $13, $14, $15, $16, 'pending_quote', $17
    )`,
    [
      id,
      reference,
      payload.source,
      payload.fullName,
      payload.companyName ?? null,
      payload.email,
      payload.phone,
      payload.eventType,
      payload.eventDate,
      payload.location,
      payload.attendees,
      payload.budgetRange,
      payload.showSlug ?? null,
      payload.showTitle ?? null,
      payload.details ?? null,
      payload.estimatedDepositEur ?? null,
      createdAt,
    ]
  );

  return {
    id,
    reference,
    source: payload.source,
    fullName: payload.fullName,
    companyName: payload.companyName ?? null,
    email: payload.email,
    phone: payload.phone,
    eventType: payload.eventType,
    eventDate: payload.eventDate,
    location: payload.location,
    attendees: payload.attendees,
    budgetRange: payload.budgetRange,
    showSlug: payload.showSlug ?? null,
    showTitle: payload.showTitle ?? null,
    details: payload.details ?? null,
    estimatedDepositEur: payload.estimatedDepositEur ?? null,
    status: "pending_quote",
    createdAt,
  };
}

export async function listBookedDatesForShow(
  showSlug: string
): Promise<string[]> {
  const rows = await sql<{ event_date: string }>(
    `SELECT event_date
     FROM bookings
     WHERE show_slug = $1 AND status <> 'cancelled'`,
    [showSlug]
  );
  return rows.map((row) => String(row.event_date));
}

export interface CreateContactPayload {
  fullName: string;
  organization?: string | null;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
}

export async function createContactMessage(
  payload: CreateContactPayload
): Promise<ContactRecord> {
  const id = crypto.randomUUID();
  const reference = generateReference("MSG");
  const createdAt = new Date().toISOString();

  await sql(
    `INSERT INTO contact_messages (
      id, reference, full_name, organization, email, phone, subject, message, status, created_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, 'new', $9
    )`,
    [
      id,
      reference,
      payload.fullName,
      payload.organization ?? null,
      payload.email,
      payload.phone ?? null,
      payload.subject,
      payload.message,
      createdAt,
    ]
  );

  return {
    id,
    reference,
    fullName: payload.fullName,
    organization: payload.organization ?? null,
    email: payload.email,
    phone: payload.phone ?? null,
    subject: payload.subject,
    message: payload.message,
    status: "new",
    createdAt,
  };
}
