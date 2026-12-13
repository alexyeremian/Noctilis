import { NextRequest, NextResponse } from "next/server";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { createContactMessage } from "@/lib/db";
import { checkRateLimit, parseBoundedJson } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const limit = checkRateLimit(request, "contact");
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          "Trop de messages envoyés récemment. Veuillez patienter quelques minutes avant de réessayer.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  const parsedBody = await parseBoundedJson(request);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { error: parsedBody.error },
      { status: parsedBody.status }
    );
  }

  const parsed = contactSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Veuillez vérifier les informations saisies.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const data = parsed.data;
    const contact = await createContactMessage({
      fullName: data.fullName,
      organization: data.organization || null,
      email: data.email,
      phone: data.phone || null,
      subject: data.subject,
      message: data.message,
    });

    return NextResponse.json({ contact }, { status: 201 });
  } catch {
    console.error("Erreur serveur lors de l'enregistrement du message contact.");
    return NextResponse.json(
      { error: "Impossible d'enregistrer votre message pour le moment." },
      { status: 500 }
    );
  }
}
