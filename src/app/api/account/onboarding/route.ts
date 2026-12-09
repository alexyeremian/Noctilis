import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { completeOnboarding, readProfile } from "@/lib/auth/accounts";
import { NEXT_COOKIE, clearNextCookie } from "@/lib/auth/cookies";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { landingFor } from "@/lib/auth/doors";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit, parseBoundedJson } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("consumer"),
    audienceKind: z.enum(["particulier", "entreprise"]),
    usageFrequency: z.enum(["une_fois", "quelques_fois", "regulierement"]),
  }),
  z.object({
    role: z.literal("provider"),
    orgSize: z.enum(["independant", "moyenne", "grande"]),
    discipline: z.enum([
      "drones",
      "lasers",
      "mapping",
      "immersif",
      "robotique",
      "pyrotechnie",
    ]),
  }),
]);

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  const limit = checkRateLimit(request, "auth-onboarding");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans un instant." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const viewer = await getSession();
  if (!viewer) {
    return NextResponse.json(
      { error: "Connectez-vous pour continuer." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const parsed = await parseBoundedJson(request);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }
  const body = bodySchema.safeParse(parsed.data);
  if (!body.success || body.data.role !== viewer.role) {
    return NextResponse.json(
      { error: "Choisissez les deux réponses pour entrer." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!viewer.onboarded) {
    const saved = await completeOnboarding(
      viewer.userId,
      body.data.role === "consumer"
        ? {
            role: "consumer",
            audienceKind: body.data.audienceKind,
            usageFrequency: body.data.usageFrequency,
          }
        : {
            role: "provider",
            orgSize: body.data.orgSize,
            discipline: body.data.discipline,
          }
    );
    if (!saved) {
      const again = await readProfile(viewer.userId);
      if (!again?.onboarded) {
        return NextResponse.json(
          { error: "Ces réponses n'ont pas pu être enregistrées." },
          { status: 409, headers: { "Cache-Control": "no-store" } }
        );
      }
    }
  }

  const next = request.cookies.get(NEXT_COOKIE)?.value;
  const response = NextResponse.json(
    { ok: true, redirect: landingFor(viewer.role, next) },
    { headers: { "Cache-Control": "no-store" } }
  );
  clearNextCookie(response);
  return response;
}
