import { NextResponse, type NextRequest } from "next/server";
import { confirmEmailToken, readProfile } from "@/lib/auth/accounts";
import { setSessionCookie } from "@/lib/auth/cookies";
import { landingFor } from "@/lib/auth/doors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  try {
    const session = await confirmEmailToken(token);
    if (!session) {
      return NextResponse.redirect(new URL("/connexion?erreur=verif", request.url));
    }
    const profile = await readProfile(session.userId);
    const dest = profile?.onboarded ? landingFor(profile.role, null) : "/bienvenue";
    const response = NextResponse.redirect(new URL(dest, request.url));
    setSessionCookie(response, session.token);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    console.error("verify_failed");
    return NextResponse.redirect(new URL("/connexion?erreur=verif", request.url));
  }
}
