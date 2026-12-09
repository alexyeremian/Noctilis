import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authenticatePassword, readProfile } from "@/lib/auth/accounts";
import { setNextCookie, setSessionCookie } from "@/lib/auth/cookies";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { landingFor, sanitizeNext } from "@/lib/auth/doors";
import { checkRateLimit, parseBoundedJson } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(128),
  ensuite: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  const limit = checkRateLimit(request, "auth-login");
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

  const parsed = await parseBoundedJson(request);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  const body = bodySchema.safeParse(parsed.data);
  if (!body.success) {
    return NextResponse.json(
      { error: "E-mail ou mot de passe incorrect." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = await authenticatePassword(
    body.data.email.toLowerCase(),
    body.data.password
  );

  if ("error" in result) {
    const error =
      result.error === "password"
        ? "Ce compte passe par Google ou Apple."
        : "E-mail ou mot de passe incorrect.";
    return NextResponse.json(
      { error },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const profile = await readProfile(result.userId);
  if (!profile) {
    return NextResponse.json(
      { error: "E-mail ou mot de passe incorrect." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const dest = profile.onboarded
    ? landingFor(profile.role, body.data.ensuite)
    : "/bienvenue";
  const response = NextResponse.json(
    { ok: true, redirect: dest },
    { headers: { "Cache-Control": "no-store" } }
  );
  setSessionCookie(response, result.token);
  if (!profile.onboarded) {
    const next = sanitizeNext(body.data.ensuite);
    if (next) setNextCookie(response, next);
  }
  return response;
}
