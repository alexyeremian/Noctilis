import { NextResponse, type NextRequest } from "next/server";
import { revokeToken } from "@/lib/auth/accounts";
import { SESSION_COOKIE, clearNextCookie, clearSessionCookie } from "@/lib/auth/cookies";
import { assertSameOriginWrite } from "@/lib/auth/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    await revokeToken(token).catch(() => undefined);
  }
  const response = NextResponse.json(
    { ok: true, redirect: "/" },
    { headers: { "Cache-Control": "no-store" } }
  );
  clearSessionCookie(response);
  clearNextCookie(response);
  return response;
}
