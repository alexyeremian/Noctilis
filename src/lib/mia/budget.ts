import { withTransaction, type SqlQuery } from "@/lib/db";

/** Appels Claude autorisés par jour civil, à Paris.
 *  La clé du site sert aux essais. Les plafonds laissent une longue session
 *  et arrêtent un visiteur qui enverrait des messages sans fin. */
const GUEST_CAP = readCap("MIA_DAILY_CALLS_GUEST", 120, 1, 500);
const USER_CAP = readCap("MIA_DAILY_CALLS_USER", 200, 1, 1000);
const ALL_CAP = readCap("MIA_DAILY_CALLS_ALL", 400, 1, 2000);

export function claudeDailyCaps(): { guest: number; user: number; all: number } {
  return { guest: GUEST_CAP, user: USER_CAP, all: ALL_CAP };
}

/** Réserve un appel. false : le plafond est atteint, Claude ne doit pas être contacté. */
export async function reserveClaudeCall(actorId: string, guest: boolean): Promise<boolean> {
  const day = parisDay();
  const personal = `${guest ? "guest" : "user"}:${actorId}`;
  const personalCap = guest ? GUEST_CAP : USER_CAP;
  try {
    await withTransaction(async (query) => {
      const personalOk = await bump(query, day, personal, personalCap);
      const globalOk = await bump(query, day, "all", ALL_CAP);
      if (!personalOk || !globalOk) throw new CapReached();
      await query(`DELETE FROM mia_model_calls WHERE day < $1::date`, [daysAgo(14)]);
    });
    return true;
  } catch (error) {
    if (error instanceof CapReached) return false;
    throw error;
  }
}

class CapReached extends Error {}

async function bump(query: SqlQuery, day: string, scope: string, cap: number): Promise<boolean> {
  const rows = await query<{ calls: number }>(
    `INSERT INTO mia_model_calls (day, scope, calls)
     VALUES ($1::date, $2, 1)
     ON CONFLICT (day, scope)
     DO UPDATE SET calls = mia_model_calls.calls + 1
     WHERE mia_model_calls.calls < $3
     RETURNING calls`,
    [day, scope, cap]
  );
  return rows.length === 1;
}

export function parisDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function daysAgo(days: number): string {
  return parisDay(new Date(Date.now() - days * 24 * 60 * 60 * 1000));
}

function readCap(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim() ?? "";
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
