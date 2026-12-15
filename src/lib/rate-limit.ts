import type { NextRequest } from "next/server";

const MAX_JSON_BYTES = 16_384; // 16 KB
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 15;
const MAX_TRACKED_KEYS = 2_000;

const bucketMap = new Map<string, number[]>();

function trimBuckets() {
  if (bucketMap.size <= MAX_TRACKED_KEYS) return;
  const drop = Math.ceil(bucketMap.size / 2);
  let left = drop;
  for (const key of bucketMap.keys()) {
    bucketMap.delete(key);
    left -= 1;
    if (left <= 0) break;
  }
}

function getClientKey(request: NextRequest, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const hops =
    forwarded
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean) ?? [];
  const ip = hops.length > 0 ? hops[hops.length - 1] : "local";
  return `${scope}:${ip}`;
}

export function checkRateLimit(
  request: NextRequest,
  scope: string,
  max = MAX_REQUESTS_PER_WINDOW
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const key = getClientKey(request, scope);
  trimBuckets();

  const timestamps = (bucketMap.get(key) ?? []).filter(
    (ts) => now - ts < WINDOW_MS
  );

  if (timestamps.length >= max) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    bucketMap.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  bucketMap.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

type Budget = { key: string; max: number; windowMs: number };

/** Retient chaque quota ensemble, ou aucun. Un refus ne consomme pas les autres. */
export function takeBudget(limits: Budget[]): boolean {
  const now = Date.now();
  trimBuckets();
  const fresh = limits.map((limit) => ({
    limit,
    timestamps: (bucketMap.get(limit.key) ?? []).filter(
      (ts) => now - ts < limit.windowMs
    ),
  }));
  if (fresh.some((item) => item.timestamps.length >= item.limit.max)) {
    for (const item of fresh) bucketMap.set(item.limit.key, item.timestamps);
    return false;
  }
  for (const item of fresh) {
    item.timestamps.push(now);
    bucketMap.set(item.limit.key, item.timestamps);
  }
  return true;
}

export function takeScopedBudget(
  request: NextRequest,
  scoped: { scope: string; max: number; windowMs: number }[],
  extra: Budget[] = []
): boolean {
  return takeBudget([
    ...scoped.map((item) => ({
      key: getClientKey(request, item.scope),
      max: item.max,
      windowMs: item.windowMs,
    })),
    ...extra,
  ]);
}

export async function parseBoundedJson(
  request: NextRequest
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "La requête dépasse la taille maximale autorisée.",
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Corps de requête illisible.",
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "La requête dépasse la taille maximale autorisée.",
    };
  }

  try {
    const data: unknown = JSON.parse(rawText);
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Format JSON invalide.",
    };
  }
}
