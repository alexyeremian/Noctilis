import crypto from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import type { BookingRecord, ContactRecord } from "@/lib/types";

let pool: pg.Pool | undefined;
let localDbPromise: Promise<PGlite> | undefined;

async function startLocalPglite(): Promise<PGlite> {
  const db = new PGlite();
  const migrationsDir = path.join(process.cwd(), "migrations");
  const files = (await readdir(migrationsDir).catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const migrationSql = await readFile(path.join(migrationsDir, file), "utf8");
    await db.exec(migrationSql);
  }
  return db;
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

  if (databaseUrl !== "") {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    const result = await pool.query(text, params);
    return result.rows as T[];
  }

  localDbPromise ??= startLocalPglite().catch((error: unknown) => {
    localDbPromise = undefined;
    throw error;
  });

  const localDb = await localDbPromise;
  const result = await localDb.query<T>(text, params);
  return result.rows;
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
