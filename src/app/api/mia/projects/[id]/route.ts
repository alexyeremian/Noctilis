import { NextResponse, type NextRequest } from "next/server";
import { miaActor, rememberGuest } from "@/lib/mia/guest";
import { listMessages, readProject } from "@/lib/mia/store";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const limit = checkRateLimit(request, "mia-read");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de lectures. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec), "Cache-Control": "no-store" } }
    );
  }
  const actor = await miaActor(request);
  if (!actor.userId) {
    return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  }
  const { id } = await context.params;
  const project = await readProject(actor.userId, id);
  if (!project) return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  const messages = await listMessages(actor.userId, id);
  const response = NextResponse.json(
    { project, messages },
    { headers: { "Cache-Control": "no-store" } }
  );
  rememberGuest(response, actor.setGuest);
  return response;
}
