import { NextResponse, type NextRequest } from "next/server";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { getSession } from "@/lib/auth/session";
import { markQuoteRequested } from "@/lib/mia/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const viewer = await getSession();
  if (!viewer) return NextResponse.json({ error: "Entrez pour demander une validation." }, { status: 401 });
  const { id } = await context.params;
  const quote = await markQuoteRequested(viewer.userId, id);
  if (!quote) return NextResponse.json({ error: "Estimation introuvable." }, { status: 404 });
  return NextResponse.json(
    {
      quote,
      note: "La demande est enregistrée sur la plateforme. Les coordonnées de l'atelier ne sont pas transmises ici.",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
