import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isUniqueViolation, registerWithPassword } from "@/lib/auth/accounts";
import { setNextCookie, setSessionCookie } from "@/lib/auth/cookies";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { sanitizeNext } from "@/lib/auth/doors";
import { hashPassword } from "@/lib/auth/password";
import { checkRateLimit, parseBoundedJson } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(128),
  role: z.enum(["consumer", "provider"]),
  ensuite: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  const limit = checkRateLimit(request, "auth-signup");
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
      { error: "Indiquez un e-mail, huit caractères, et votre place." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const created = await registerWithPassword({
      email: body.data.email.toLowerCase(),
      passwordHash: await hashPassword(body.data.password),
      role: body.data.role,
    });
    const response = NextResponse.json(
      { ok: true, redirect: "/bienvenue" },
      { headers: { "Cache-Control": "no-store" } }
    );
    setSessionCookie(response, created.token);
    const next = sanitizeNext(body.data.ensuite);
    if (next) setNextCookie(response, next);
    return response;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "Cet e-mail a déjà un accès. Entrez avec votre mot de passe." },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error("signup_failed");
    return NextResponse.json(
      { error: "Impossible de créer l'accès pour le moment." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
