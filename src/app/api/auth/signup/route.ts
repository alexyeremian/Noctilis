import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { beginPasswordSignup, confirmEmailToken, readProfile } from "@/lib/auth/accounts";
import { setNextCookie, setSessionCookie } from "@/lib/auth/cookies";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { landingFor, sanitizeNext } from "@/lib/auth/doors";
import {
  sendExistingAccountNotice,
  sendVerificationLink,
  verificationMailReady,
} from "@/lib/auth/mail";
import { publicOrigin } from "@/lib/auth/oauth";
import { hashPassword } from "@/lib/auth/password";
import { checkRateLimit, parseBoundedJson, takeScopedBudget } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(128),
  role: z.enum(["consumer", "provider"]),
  ensuite: z.string().max(200).optional(),
});

function pendingResponse(sent: boolean) {
  const response = NextResponse.json(
    { ok: true, checkEmail: true, sent },
    { headers: { "Cache-Control": "no-store" } }
  );
  return response;
}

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

  const sent = verificationMailReady();
  const email = body.data.email.toLowerCase();
  if (!sent) {
    try {
      const pending = await beginPasswordSignup({
        email,
        passwordHash: await hashPassword(body.data.password),
        role: body.data.role,
      });
      if (pending.deliver === "notice") {
        return NextResponse.json(
          { error: "Cette adresse a déjà un accès. Entrez avec le mot de passe." },
          { status: 409, headers: { "Cache-Control": "no-store" } }
        );
      }
      const session = await confirmEmailToken(pending.token);
      if (!session) {
        return NextResponse.json(
          { error: "Impossible de créer l'accès pour le moment." },
          { status: 500, headers: { "Cache-Control": "no-store" } }
        );
      }
      const profile = await readProfile(session.userId);
      const dest = profile?.onboarded
        ? landingFor(profile.role, body.data.ensuite)
        : "/bienvenue";
      const response = NextResponse.json(
        { ok: true, redirect: dest },
        { headers: { "Cache-Control": "no-store" } }
      );
      setSessionCookie(response, session.token);
      if (!profile?.onboarded) {
        const next = sanitizeNext(body.data.ensuite);
        if (next) setNextCookie(response, next);
      }
      return response;
    } catch {
      console.error("signup_failed");
      return NextResponse.json(
        { error: "Impossible de créer l'accès pour le moment." },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      );
    }
  }
  const maySend =
    takeScopedBudget(
      request,
      [{ scope: "auth-signup-mail", max: 5, windowMs: 60 * 60 * 1000 }],
      [
        { key: `signup-mail:${email}`, max: 1, windowMs: 30 * 60 * 1000 },
        { key: "signup-mail:all", max: 30, windowMs: 60 * 60 * 1000 },
      ]
    );
  try {
    if (maySend) {
      const pending = await beginPasswordSignup({
        email,
        passwordHash: await hashPassword(body.data.password),
        role: body.data.role,
      });
      try {
        if (pending.deliver === "link") {
          const link = `${publicOrigin(request)}/api/auth/verify?token=${encodeURIComponent(pending.token)}`;
          await sendVerificationLink(email, link);
        } else {
          await sendExistingAccountNotice(email);
        }
      } catch {
        console.error("verify_mail_failed");
      }
    }
    const response = pendingResponse(sent);
    const next = sanitizeNext(body.data.ensuite);
    if (next) setNextCookie(response, next);
    return response;
  } catch {
    console.error("signup_failed");
    return NextResponse.json(
      { error: "Impossible de créer l'accès pour le moment." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
