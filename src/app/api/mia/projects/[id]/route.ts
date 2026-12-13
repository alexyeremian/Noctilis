import { NextResponse, type NextRequest } from "next/server";
import { miaActor, rememberGuest } from "@/lib/mia/guest";
import { listMessages, readProject } from "@/lib/mia/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await miaActor(request);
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
