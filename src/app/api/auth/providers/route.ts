import { NextResponse } from "next/server";
import { oauthAvailability } from "@/lib/auth/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(oauthAvailability(), {
    headers: { "Cache-Control": "no-store" },
  });
}
