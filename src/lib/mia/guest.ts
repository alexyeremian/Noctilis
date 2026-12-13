import { randomUUID } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { sql } from "@/lib/db";

export const MIA_GUEST_COOKIE = "noctilis_mia_guest";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function guestEmail(userId: string): string {
  return `invite-${userId}@mia.noctilis.local`;
}

/** Compte connecté, ou visiteur déjà émis. Ne crée aucune ligne. */
export async function miaActor(
  request: NextRequest
): Promise<{ userId: string | null; setGuest: string | null }> {
  const session = await getSession();
  if (session) return { userId: session.userId, setGuest: null };
  const current = request.cookies.get(MIA_GUEST_COOKIE)?.value ?? "";
  if (!UUID.test(current)) return { userId: null, setGuest: null };
  const rows = await sql<{ id: string }>(
    `SELECT id FROM users WHERE id = $1 AND email = $2`,
    [current, guestEmail(current)]
  );
  if (!rows[0]) return { userId: null, setGuest: null };
  return { userId: current, setGuest: null };
}

/** Nouveau visiteur, uniquement après le quota d'appels. */
export async function issueGuest(): Promise<{ userId: string; setGuest: string }> {
  const userId = randomUUID();
  await sql(`INSERT INTO users (id, email) VALUES ($1, $2)`, [userId, guestEmail(userId)]);
  return { userId, setGuest: userId };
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
