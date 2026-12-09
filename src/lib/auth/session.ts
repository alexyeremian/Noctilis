import { cache } from "react";
import { cookies } from "next/headers";
import { hashToken, readProfile, revokeToken } from "@/lib/auth/accounts";
import { SESSION_COOKIE } from "@/lib/auth/cookies";
import { sql } from "@/lib/db";
import type { Viewer } from "@/lib/auth/types";

export type SessionViewer = Viewer & { userId: string };

function isControlFlow(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
  );
}

export const getSession = cache(async (): Promise<SessionViewer | null> => {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token || token.length < 32 || token.length > 128) return null;

    const tokenHash = hashToken(token);
    const rows = await sql<{ user_id: string; expires_at: string | Date }>(
      `SELECT user_id, expires_at FROM sessions WHERE token_hash = $1`,
      [tokenHash]
    );
    const row = rows[0];
    if (!row) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await revokeToken(token);
      return null;
    }

    const viewer = await readProfile(row.user_id);
    if (!viewer) return null;
    return { ...viewer, userId: row.user_id };
  } catch (error) {
    if (isControlFlow(error)) throw error;
    console.error("session_unavailable");
    return null;
  }
});
