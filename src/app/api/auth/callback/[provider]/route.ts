import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { establishOAuthAccount, hashToken, readProfile } from "@/lib/auth/accounts";
import {
  INTENDED_ROLE_COOKIE,
  NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  clearNextCookie,
  clearOAuthCookies,
  setSessionCookie,
} from "@/lib/auth/cookies";
import { landingFor } from "@/lib/auth/doors";
import { exchangeOAuthCode, type OAuthProviderName } from "@/lib/auth/oauth";
import { isAccountRole } from "@/lib/auth/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isProvider(value: string): value is OAuthProviderName {
  return value === "google" || value === "apple";
}

function safeEqual(leftValue: string, rightValue: string): boolean {
  const left = Buffer.from(leftValue);
  const right = Buffer.from(rightValue);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function fail(request: NextRequest, code: string) {
  const response = NextResponse.redirect(
    new URL(`/connexion?erreur=${code}`, request.url)
  );
  clearOAuthCookies(response);
  return response;
}

async function readPayload(request: NextRequest): Promise<{
  code: string | null;
  state: string | null;
  error: string | null;
}> {
  if (request.method === "POST") {
    const length = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(length) && length > 20_000) {
      return { code: null, state: null, error: "size" };
    }
    const form = await request.formData();
    const code = form.get("code");
    const state = form.get("state");
    const error = form.get("error");
    return {
      code: typeof code === "string" ? code : null,
      state: typeof state === "string" ? state : null,
      error: typeof error === "string" ? error : null,
    };
  }
  return {
    code: request.nextUrl.searchParams.get("code"),
    state: request.nextUrl.searchParams.get("state"),
    error: request.nextUrl.searchParams.get("error"),
  };
}

async function handle(request: NextRequest, provider: string) {
  if (!isProvider(provider)) return fail(request, "oauth");
  const payload = await readPayload(request);
  if (payload.error || !payload.code || !payload.state) return fail(request, "oauth");
  if (payload.code.length > 2048 || payload.state.length > 200) return fail(request, "oauth");

  const expected = request.cookies.get(OAUTH_STATE_COOKIE)?.value ?? "";
  if (!expected || !safeEqual(expected, hashToken(payload.state))) {
    return fail(request, "oauth");
  }

  const roleCookie = request.cookies.get(INTENDED_ROLE_COOKIE)?.value ?? null;
  const role = isAccountRole(roleCookie) ? roleCookie : null;
  const next = request.cookies.get(NEXT_COOKIE)?.value ?? null;

  try {
    const identity = await exchangeOAuthCode({
      provider,
      request,
      code: payload.code,
      codeVerifier: request.cookies.get(OAUTH_VERIFIER_COOKIE)?.value ?? null,
    });
    const account = await establishOAuthAccount({
      provider,
      sub: identity.sub,
      email: identity.email,
      emailVerified: identity.emailVerified,
      role,
    });
    if ("error" in account) {
      return fail(request, account.error === "role" ? "role" : "oauth");
    }
    const profile = await readProfile(account.userId);
    if (!profile) return fail(request, "oauth");

    const dest = profile.onboarded ? landingFor(profile.role, next) : "/bienvenue";
    const response = NextResponse.redirect(new URL(dest, request.url));
    setSessionCookie(response, account.token);
    clearOAuthCookies(response);
    if (profile.onboarded) clearNextCookie(response);
    return response;
  } catch {
    return fail(request, "oauth");
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  return handle(request, provider);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  return handle(request, provider);
}
