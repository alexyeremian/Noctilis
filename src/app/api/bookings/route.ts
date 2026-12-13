import { NextRequest, NextResponse } from "next/server";
import { getShowBySlug } from "@/data/shows";
import { assertSameOriginWrite } from "@/lib/auth/csrf";
import { createBooking } from "@/lib/db";
import { paymentGateway } from "@/lib/payments";
import { checkRateLimit, parseBoundedJson } from "@/lib/rate-limit";
import { bookingSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!assertSameOriginWrite(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const limit = checkRateLimit(request, "bookings");
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          "Trop de demandes envoyées récemment. Veuillez patienter quelques minutes avant de réessayer.",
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

  const parsed = bookingSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Certains champs du formulaire sont invalides ou incomplets.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const data = parsed.data;
    const selectedShow = data.showSlug
      ? getShowBySlug(data.showSlug)
      : undefined;
    const paymentSchedule = paymentGateway.buildSchedule(
      selectedShow?.priceFromEur ?? null
    );

    const booking = await createBooking({
      source: data.source,
      fullName: data.fullName,
      companyName: data.companyName || null,
      email: data.email,
      phone: data.phone,
      eventType: data.eventType,
      eventDate: data.eventDate,
      location: data.location,
      attendees: data.attendees,
      budgetRange: data.budgetRange,
      showSlug: selectedShow?.slug ?? null,
      showTitle: selectedShow?.title ?? null,
      details: data.details || null,
      estimatedDepositEur: paymentSchedule.depositAmountEur,
    });

    const checkoutDraft =
      paymentSchedule.depositAmountEur !== null
        ? paymentGateway.prepareDepositDraft({
            bookingReference: booking.reference,
            customerEmail: booking.email,
            showTitle: booking.showTitle ?? "Spectacle sur mesure Noctilis",
            depositAmountEur: paymentSchedule.depositAmountEur,
          })
        : null;

    return NextResponse.json(
      {
        booking,
        paymentSchedule,
        checkoutDraft,
      },
      { status: 201 }
    );
  } catch {
    console.error("Erreur serveur lors de l'enregistrement de la réservation.");
    return NextResponse.json(
      { error: "Une erreur serveur est survenue lors de l'enregistrement." },
      { status: 500 }
    );
  }
}
