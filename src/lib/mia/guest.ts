import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { withTransaction, sql } from "@/lib/db";

export const MIA_GUEST_COOKIE = "noctilis_mia_guest";

const TOKEN = /^[A-Za-z0-9_-]{43,80}$/;

function guestEmail(userId: string): string {
  return `invite-${userId}@mia.noctilis.local`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Compte connecté, ou visiteur dont le jeton a été émis ici. Ne crée aucune ligne. */
export async function miaActor(
  request: NextRequest
): Promise<{ userId: string | null; setGuest: string | null; guest: boolean }> {
  const session = await getSession();
  if (session) return { userId: session.userId, setGuest: null, guest: false };
  const token = request.cookies.get(MIA_GUEST_COOKIE)?.value ?? "";
  if (!TOKEN.test(token)) return { userId: null, setGuest: null, guest: true };
  const rows = await sql<{ user_id: string }>(
    `SELECT user_id FROM mia_guest_tokens WHERE token_hash = $1 AND expires_at > NOW()`,
    [hashToken(token)]
  );
  return { userId: rows[0]?.user_id ?? null, setGuest: null, guest: true };
}

/** Nouveau visiteur. À n'appeler qu'après le quota, et seulement pour une conversation valide. */
export async function issueGuest(): Promise<{ userId: string; setGuest: string }> {
  const userId = randomUUID();
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await withTransaction(async (query) => {
    await query(`INSERT INTO users (id, email) VALUES ($1, $2)`, [userId, guestEmail(userId)]);
    await query(
      `INSERT INTO mia_guest_tokens (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
      [hashToken(token), userId, expires]
    );
  });
  return { userId, setGuest: token };
}

export function guestCookieHeader(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${MIA_GUEST_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}${secure}`;
}

export function rememberGuest(response: NextResponse, token: string | null) {
  if (!token) return;
  response.cookies.set(MIA_GUEST_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
