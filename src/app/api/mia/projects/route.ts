import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listProjects } from "@/lib/mia/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const viewer = await getSession();
  if (!viewer) return NextResponse.json({ error: "Entrez pour retrouver un projet." }, { status: 401 });
  const projects = await listProjects(viewer.userId);
  return NextResponse.json({ projects }, { headers: { "Cache-Control": "no-store" } });
}
