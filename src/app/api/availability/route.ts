import { NextRequest, NextResponse } from "next/server";
import { getShowBySlug } from "@/data/shows";
import { getUpcomingAvailability } from "@/lib/availability";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const rawSlug =
      request.nextUrl.searchParams.get("show") || "constellation-imperiale";
    const resolvedShow = getShowBySlug(rawSlug);
    const showSlug = resolvedShow?.slug ?? "constellation-imperiale";

    const countParam = Number(request.nextUrl.searchParams.get("count") || "8");
    const count = Number.isFinite(countParam)
      ? Math.min(Math.max(Math.round(countParam), 4), 16)
      : 8;

    const availability = await getUpcomingAvailability(showSlug, count);
    return NextResponse.json(availability);
  } catch {
    console.error("Erreur serveur lors de la lecture des disponibilités.");
    return NextResponse.json(
      { error: "Impossible de consulter les disponibilités pour le moment." },
      { status: 500 }
    );
  }
}
