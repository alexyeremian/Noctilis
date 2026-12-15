import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { applyDeckOps, changedSections, deckOpsSchema, parseDeckCommand, resolveDeck } from "@/lib/mia/deck";
import { locateDeck } from "@/lib/mia/deck-place";
import { noteExplicitFacts } from "@/lib/mia/memory";
import { issueGuest, miaActor, rememberGuest } from "@/lib/mia/guest";
import { createProject, listProjects, logMiaAction, readProject, saveBrief, saveDeck } from "@/lib/mia/store";
import { emptyBrief } from "@/lib/mia/types";
import { checkRateLimit, parseBoundedJson, takeScopedBudget } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    projectId: z.string().uuid().optional(),
    ops: deckOpsSchema.optional(),
    command: z.string().trim().min(1).max(300).optional(),
  })
  .refine((value) => Boolean(value.ops) !== Boolean(value.command), "ops ou command");

/** Édition directe de la présentation, sans modèle : opérations validées ou commande courte reconnue. */
export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const limit = checkRateLimit(request, "mia-deck", 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de modifications. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }
  const parsed = await parseBoundedJson(request);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = bodySchema.safeParse(parsed.data);
  if (!body.success) return NextResponse.json({ error: "Modification illisible." }, { status: 400 });

  const ops = body.data.ops ?? parseDeckCommand(body.data.command ?? "");
  if (!ops) {
    return NextResponse.json({ error: "Commande non reconnue.", unparsed: true }, { status: 422 });
  }

  const actor = await miaActor(request);
  let userId = actor.userId;
  let setGuest = actor.setGuest;
  if (!userId) {
    if (body.data.projectId) return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
    const allowed = takeScopedBudget(
      request,
      [{ scope: "mia-guest", max: 6, windowMs: 60 * 60 * 1000 }],
      [{ key: "mia-guest:all", max: 40, windowMs: 60 * 60 * 1000 }]
    );
    if (!allowed) {
      return NextResponse.json({ error: "Trop de demandes. Réessayez plus tard." }, { status: 429, headers: { "Retry-After": "3600" } });
    }
    const issued = await issueGuest();
    userId = issued.userId;
    setGuest = issued.setGuest;
  }

  const existing = body.data.projectId ? await readProject(userId, body.data.projectId) : null;
  if (body.data.projectId && !existing) {
    return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  }
  const project = existing ?? (await createProject(userId, "Présentation Mia Studio", emptyBrief()));
  const before = project.deck ? resolveDeck(project.deck, project.brief) : null;
  const brief = body.data.command ? noteExplicitFacts(project.brief, body.data.command) : project.brief;
  const briefChanged = JSON.stringify(brief) !== JSON.stringify(project.brief);
  if (briefChanged) await saveBrief(userId, project.id, brief);
  const result = applyDeckOps(project.deck, brief, ops);
  if (briefChanged) result.deck = { ...result.deck, notes: [...result.deck.notes, "Mémoire du projet mise à jour."] };
  result.deck = await locateDeck(result.deck, brief);
  await saveDeck(userId, project.id, result.deck);
  await logMiaAction(project.id, "studio_edit", true).catch(() => undefined);
  const view = resolveDeck(result.deck, brief);

  const response = NextResponse.json(
    {
      projectId: project.id,
      projects: (await listProjects(userId)).map((item) => ({ id: item.id, title: item.title, updatedAt: item.updatedAt })),
      view,
      changed: changedSections(before, view),
      notes: result.notes,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
  rememberGuest(response, setGuest);
  return response;
}
