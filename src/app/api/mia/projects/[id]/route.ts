import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { miaActor, rememberGuest } from "@/lib/mia/guest";
import { resolveDeck } from "@/lib/mia/deck";
import { deleteProject, listMessages, readProject, renameProject } from "@/lib/mia/store";
import { checkRateLimit, parseBoundedJson } from "@/lib/rate-limit";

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
    { project, messages, deckView: project.deck ? resolveDeck(project.deck, project.brief) : null },
    { headers: { "Cache-Control": "no-store" } }
  );
  rememberGuest(response, actor.setGuest);
  return response;
}

const titleSchema = z.object({ title: z.string().trim().min(1).max(80) });

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const actor = await miaActor(request);
  if (!actor.userId) return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  const parsed = await parseBoundedJson(request);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = titleSchema.safeParse(parsed.data);
  if (!body.success) return NextResponse.json({ error: "Titre illisible." }, { status: 400 });
  const { id } = await context.params;
  const renamed = await renameProject(actor.userId, id, body.data.title);
  if (!renamed) return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  const response = NextResponse.json({ id, title: body.data.title }, { headers: { "Cache-Control": "no-store" } });
  rememberGuest(response, actor.setGuest);
  return response;
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const actor = await miaActor(request);
  if (!actor.userId) return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  const { id } = await context.params;
  const removed = await deleteProject(actor.userId, id);
  if (!removed) return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  const response = NextResponse.json({ id }, { headers: { "Cache-Control": "no-store" } });
  rememberGuest(response, actor.setGuest);
  return response;
}
