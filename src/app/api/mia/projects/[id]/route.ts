import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listMessages, readProject } from "@/lib/mia/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const viewer = await getSession();
  if (!viewer) return NextResponse.json({ error: "Entrez pour retrouver un projet." }, { status: 401 });
  const { id } = await context.params;
  const project = await readProject(viewer.userId, id);
  if (!project) return NextResponse.json({ error: "Ce projet est introuvable." }, { status: 404 });
  const messages = await listMessages(viewer.userId, id);
  return NextResponse.json({ project, messages }, { headers: { "Cache-Control": "no-store" } });
}
