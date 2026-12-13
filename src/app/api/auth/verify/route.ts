import { NextResponse, type NextRequest } from "next/server";
import { completeSignupFromLink, pendingSignupOpen, readProfile } from "@/lib/auth/accounts";
import { setSessionCookie } from "@/lib/auth/cookies";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { landingFor } from "@/lib/auth/doors";
import { hashPassword } from "@/lib/auth/password";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOKEN = /^[A-Za-z0-9_-]{20,200}$/;

function failed(request: NextRequest) {
  return NextResponse.redirect(new URL("/connexion?erreur=verif", request.url));
}

function confirmPage(token: string, rejected: boolean) {
  const notice = rejected
    ? "<p>Le mot de passe doit contenir au moins huit caractères.</p>"
    : "<p>Choisissez le mot de passe de cet accès. Le lien ne connecte personne tant que vous ne validez pas ici. Si vous n'avez pas demandé d'accès, fermez cette page.</p>";
  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>Confirmer l'accès</title>
</head>
<body>
  <main>
    <h1>Confirmer l'accès</h1>
    ${notice}
    <form method="post" action="/api/auth/verify">
      <input type="hidden" name="token" value="${token}">
      <label>Mot de passe <input type="password" name="password" minlength="8" maxlength="128" required autocomplete="new-password"></label>
      <button type="submit">Créer l'accès</button>
    </form>
  </main>
</body>
</html>`;
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function GET(request: NextRequest) {
  const limit = checkRateLimit(request, "auth-verify");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec), "Cache-Control": "no-store" } }
    );
  }
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!TOKEN.test(token)) return failed(request);
  const open = await pendingSignupOpen(token);
  if (!open) return failed(request);
  return confirmPage(token, false);
}

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const limit = checkRateLimit(request, "auth-verify");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec), "Cache-Control": "no-store" } }
    );
  }
  let token = "";
  let password = "";
  try {
    const form = await request.formData();
    token = String(form.get("token") ?? "");
    password = String(form.get("password") ?? "");
  } catch {
    return failed(request);
  }
  if (!TOKEN.test(token)) return failed(request);
  if (password.length < 8 || password.length > 128) return confirmPage(token, true);
  try {
    const session = await completeSignupFromLink({
      rawToken: token,
      passwordHash: await hashPassword(password),
    });
    if (!session) return failed(request);
    const profile = await readProfile(session.userId);
    const dest = profile?.onboarded ? landingFor(profile.role, null) : "/bienvenue";
    const response = NextResponse.redirect(new URL(dest, request.url));
    setSessionCookie(response, session.token);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    console.error("verify_failed");
    return failed(request);
  }
}
