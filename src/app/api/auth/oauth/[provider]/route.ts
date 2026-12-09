import { NextResponse, type NextRequest } from "next/server";
import { hashToken } from "@/lib/auth/accounts";
import {
  INTENDED_ROLE_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  setNextCookie,
  setOAuthCookie,
} from "@/lib/auth/cookies";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { sanitizeNext } from "@/lib/auth/doors";
import {
  authorizeUrl,
  createOAuthState,
  createPkce,
  oauthConfigured,
  type OAuthProviderName,
} from "@/lib/auth/oauth";
import { isAccountRole } from "@/lib/auth/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isProvider(value: string): value is OAuthProviderName {
  return value === "google" || value === "apple";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: raw } = await context.params;
  if (!isProvider(raw)) {
    return NextResponse.redirect(new URL("/connexion?erreur=oauth", request.url));
  }
  if (!assertSameOriginWrite(request)) {
    return NextResponse.redirect(new URL("/connexion?erreur=oauth", request.url));
  }

  const role = request.nextUrl.searchParams.get("role");
  if (!isAccountRole(role)) {
    return NextResponse.redirect(new URL("/connexion?erreur=role", request.url));
  }
  if (!oauthConfigured(raw)) {
    return NextResponse.redirect(new URL("/connexion?erreur=config", request.url));
  }

  const state = createOAuthState();
  const pkce = raw === "google" ? createPkce() : null;
  const destination = authorizeUrl({
    provider: raw,
    request,
    state,
    codeChallenge: pkce?.challenge ?? null,
  });
  const response = NextResponse.redirect(destination);
  setOAuthCookie(response, OAUTH_STATE_COOKIE, hashToken(state));
  if (pkce) setOAuthCookie(response, OAUTH_VERIFIER_COOKIE, pkce.verifier);
  setOAuthCookie(response, INTENDED_ROLE_COOKIE, role);
  const next = sanitizeNext(request.nextUrl.searchParams.get("ensuite"));
  if (next) setNextCookie(response, next);
  return response;
}
