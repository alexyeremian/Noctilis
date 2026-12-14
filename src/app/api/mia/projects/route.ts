import { NextResponse, type NextRequest } from "next/server";
import { miaActor, rememberGuest } from "@/lib/mia/guest";
import { listProjects } from "@/lib/mia/store";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const limit = checkRateLimit(request, "mia-read");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de lectures. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }
  const actor = await miaActor(request);
  if (!actor.userId) return NextResponse.json({ projects: [] }, { headers: { "Cache-Control": "no-store" } });
  const projects = await listProjects(actor.userId);
  const response = NextResponse.json({ projects }, { headers: { "Cache-Control": "no-store" } });
  rememberGuest(response, actor.setGuest);
  return response;
}
