import { type NextRequest } from "next/server";
import { z } from "zod";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { runMiaTurn } from "@/lib/mia/agent";
import { changedSections, resolveDeck, type DeckView } from "@/lib/mia/deck";
import { locateDeck } from "@/lib/mia/deck-place";
import { reserveClaudeCall } from "@/lib/mia/budget";
import { guestCookieHeader, issueGuest, miaActor } from "@/lib/mia/guest";
import { MiaModelError, modelReady, publicModelError } from "@/lib/mia/llm";
import { noteExplicitFacts } from "@/lib/mia/memory";
import {
  appendMessage,
  createProject,
  listMessages,
  listProjects,
  logMiaAction,
  readProject,
  saveBrief,
  saveDeck,
  saveQuote,
} from "@/lib/mia/store";
import { emptyBrief, type MiaBlock, type MiaMessage } from "@/lib/mia/types";
import { checkRateLimit, parseBoundedJson, takeScopedBudget } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const bodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  projectId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return Response.json({ error: "Requête refusée." }, { status: 403 });
  }
  const limit = checkRateLimit(request, "mia-chat", 40);
  if (!limit.allowed) {
    return Response.json(
      { error: "Trop de messages. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }
  const actor = await miaActor(request);
  const parsed = await parseBoundedJson(request);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: parsed.status });
  const body = bodySchema.safeParse(parsed.data);
  if (!body.success) return Response.json({ error: "Message illisible." }, { status: 400 });

  let userId = actor.userId;
  let setGuest = actor.setGuest;
  if (!userId) {
    const allowed = takeScopedBudget(
      request,
      [{ scope: "mia-guest", max: 6, windowMs: 60 * 60 * 1000 }],
      [{ key: "mia-guest:all", max: 40, windowMs: 60 * 60 * 1000 }]
    );
    if (!allowed) {
      return Response.json(
        { error: "Trop de messages. Réessayez dans un instant." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }
    const issued = await issueGuest();
    userId = issued.userId;
    setGuest = issued.setGuest;
  }

  const existing = body.data.projectId ? await readProject(userId, body.data.projectId) : null;
  if (body.data.projectId && !existing) {
    return Response.json({ error: "Ce projet est introuvable." }, { status: 404 });
  }
  const project = existing ?? (await createProject(userId, body.data.message, emptyBrief()));
  const history = await listMessages(userId, project.id);
  await appendMessage({ projectId: project.id, role: "user", text: body.data.message, blocks: [] });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      try {
        const projects = await projectList(userId);
        send("meta", { projectId: project.id, projects });
        let shownView: DeckView | null = project.deck ? resolveDeck(project.deck, project.brief) : null;
        const result = await runMiaTurn({
          brief: project.brief,
          deck: project.deck,
          onDeck: (deck, brief) => {
            const view = resolveDeck(deck, brief);
            send("deck", { view, changed: changedSections(shownView, view) });
            shownView = view;
          },
          history: history.map((item) => ({ role: item.role, text: item.text, blocks: item.blocks })),
          message: body.data.message,
          signal: request.signal,
          onDelta: (text) => send("delta", { text }),
          onBlock: (block) => send("block", { block }),
          onAction: async (tool, ok) => {
            await logMiaAction(project.id, tool, ok).catch(() => undefined);
          },
          beforeModel: async () => {
            if (!modelReady()) return;
            let allowed = false;
            try {
              allowed = await reserveClaudeCall(userId, actor.guest || setGuest !== null);
            } catch {
              throw new MiaModelError("upstream");
            }
            if (!allowed) throw new MiaModelError("budget");
          },
        });
        let blocks: MiaBlock[] = result.blocks;
        if (result.quote) {
          const saved = await saveQuote(userId, project.id, result.quote);
          blocks = result.blocks.map((block) => (block.type === "quote" ? { type: "quote", quote: saved } : block));
        }
        await saveBrief(userId, project.id, result.brief);
        if (result.deck) {
          const deck = await locateDeck(result.deck, result.brief);
          if (result.deckChanged || deck !== result.deck) await saveDeck(userId, project.id, deck);
          const view = resolveDeck(deck, result.brief);
          const changed = changedSections(shownView, view);
          if (changed.length > 0) send("deck", { view, changed });
        }
        const mia: MiaMessage = await appendMessage({
          projectId: project.id,
          role: "mia",
          text: result.text,
          blocks,
        });
        send("done", { message: mia, projects: await projectList(userId) });
      } catch (error) {
        console.error(error instanceof MiaModelError ? `mia_model_${error.code}` : "mia_turn_failed");
        await saveBrief(userId, project.id, noteExplicitFacts(project.brief, body.data.message)).catch(() => undefined);
        send("error", { error: publicModelError(error) });
      } finally {
        controller.close();
      }
    },
  });

  const headers = new Headers({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Accel-Buffering": "no",
  });
  if (setGuest) headers.append("Set-Cookie", guestCookieHeader(setGuest));
  return new Response(stream, { headers });
}

async function projectList(userId: string) {
  return (await listProjects(userId)).map((item) => ({
    id: item.id,
    title: item.title,
    updatedAt: item.updatedAt,
  }));
}
