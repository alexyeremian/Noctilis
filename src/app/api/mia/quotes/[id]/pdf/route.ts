import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { quotePdf } from "@/lib/mia/pdf";
import { readQuote } from "@/lib/mia/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const viewer = await getSession();
  if (!viewer) return NextResponse.json({ error: "Entrez pour télécharger." }, { status: 401 });
  const { id } = await context.params;
  const quote = await readQuote(viewer.userId, id);
  if (!quote) return NextResponse.json({ error: "Estimation introuvable." }, { status: 404 });
  const pdf = quotePdf(quote);
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="noctilis-estimation.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
