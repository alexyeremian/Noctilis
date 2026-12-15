import { type NextRequest } from "next/server";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { advanceInpiSync } from "@/lib/inpi/sync";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return Response.json({ error: "Requête refusée." }, { status: 403 });
  }
  const limit = checkRateLimit(request, "inpi-sync", 20);
  if (!limit.allowed) {
    return Response.json(
      { error: "Trop de récupérations. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }
  try {
    const progress = await advanceInpiSync({ budgetMs: 20_000 });
    return Response.json(progress);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("inpi_sync_failed");
    const safe =
      message === "identifiants INPI refusés" || message === "compte INPI absent" || message === "INPI saturé"
        ? message
        : "La récupération n'a pas abouti.";
    return Response.json({ error: safe }, { status: 502 });
  }
}
