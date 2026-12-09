import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const viewer = await getSession();
  return NextResponse.json(
    {
      viewer: viewer
        ? {
            email: viewer.email,
            role: viewer.role,
            onboarded: viewer.onboarded,
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
