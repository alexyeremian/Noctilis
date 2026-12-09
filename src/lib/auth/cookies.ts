import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "noctilis_session";
export const OAUTH_STATE_COOKIE = "noctilis_oauth_state";
export const OAUTH_VERIFIER_COOKIE = "noctilis_oauth_verifier";
export const INTENDED_ROLE_COOKIE = "noctilis_intended_role";
export const NEXT_COOKIE = "noctilis_next";

const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const OAUTH_MAX_AGE = 60 * 10;

function base() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    ...base(),
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    ...base(),
    sameSite: "lax",
    maxAge: 0,
  });
}

/** Cookies du aller OAuth. En production, SameSite=None pour le POST Apple. */
export function setOAuthCookie(
  response: NextResponse,
  name: string,
  value: string
) {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(name, value, {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/api/auth",
    maxAge: OAUTH_MAX_AGE,
  });
}

export function clearOAuthCookies(response: NextResponse) {
  for (const name of [OAUTH_STATE_COOKIE, OAUTH_VERIFIER_COOKIE, INTENDED_ROLE_COOKIE]) {
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set(name, "", {
      httpOnly: true,
      secure,
      sameSite: secure ? "none" : "lax",
      path: "/api/auth",
      maxAge: 0,
    });
  }
}

export function setNextCookie(response: NextResponse, path: string) {
  response.cookies.set(NEXT_COOKIE, path, {
    ...base(),
    sameSite: "lax",
    maxAge: OAUTH_MAX_AGE,
  });
}

export function clearNextCookie(response: NextResponse) {
  response.cookies.set(NEXT_COOKIE, "", {
    ...base(),
    sameSite: "lax",
    maxAge: 0,
  });
}
