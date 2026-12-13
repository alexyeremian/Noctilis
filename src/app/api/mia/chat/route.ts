import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { getSession } from "@/lib/auth/session";
import { buildReply } from "@/lib/mia/reply";
import {
  appendMessage,
  createProject,
  listProjects,
  readProject,
  saveBrief,
  saveQuote,
} from "@/lib/mia/store";
import { emptyBrief, type MiaAction, type MiaBlock } from "@/lib/mia/types";
import { checkRateLimit, parseBoundedJson } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("select_show"), slug: z.string().regex(/^[a-z0-9-]{1,80}$/) }),
  z.object({ type: z.literal("quote_show"), slug: z.string().regex(/^[a-z0-9-]{1,80}$/) }),
  z.object({ type: z.literal("compare") }),
  z.object({ type: z.literal("places") }),
]);

const bodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  projectId: z.string().uuid().optional(),
  action: actionSchema.optional(),
});

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const viewer = await getSession();
  if (!viewer) {
    return NextResponse.json({ error: "Entrez pour parler à Mia." }, { status: 401 });
  }
  const limit = checkRateLimit(request, "mia-chat");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de messages. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }
  const parsed = await parseBoundedJson(request);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }
  const body = bodySchema.safeParse(parsed.data);
  if (!body.success) {
    return NextResponse.json({ error: "Message illisible." }, { status: 400 });
  }

  const existing = body.data.projectId
    ? await readProject(viewer.userId, body.data.projectId)
    : null;
  if (body.data.projectId && !existing) {
    return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  }
  const project =
    existing ??
    (await createProject(viewer.userId, body.data.message, emptyBrief()));

  const reply = await buildReply({
    brief: project.brief,
    message: body.data.message,
    userId: viewer.userId,
    action: body.data.action as MiaAction | undefined,
  });
  let blocks: MiaBlock[] = reply.blocks;
  if (reply.quote) {
    const saved = await saveQuote(viewer.userId, project.id, reply.quote);
    blocks = reply.blocks.map((block) =>
      block.type === "quote" ? { type: "quote", quote: saved } : block
    );
  }
  await saveBrief(viewer.userId, project.id, reply.brief);
  await appendMessage({
    projectId: project.id,
    role: "user",
    text: body.data.message,
    blocks: [],
  });
  const mia = await appendMessage({
    projectId: project.id,
    role: "mia",
    text: reply.text,
    blocks,
  });
  const projects = (await listProjects(viewer.userId)).map((item) => ({
    id: item.id,
    title: item.title,
    updatedAt: item.updatedAt,
  }));
  return NextResponse.json(
    { projectId: project.id, message: mia, projects },
    { headers: { "Cache-Control": "no-store" } }
  );
}
