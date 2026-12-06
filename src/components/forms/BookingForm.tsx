"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { SHOWS, getShowBySlug } from "@/data/shows";
import { AvailabilityPreview } from "@/components/shows/AvailabilityPreview";
import {
  ATTENDEE_OPTIONS,
  BUDGET_OPTIONS,
  EVENT_TYPE_OPTIONS,
  bookingSchema,
} from "@/lib/validation";
import type { BookingRecord } from "@/lib/types";
import type { CheckoutSessionDraft, PaymentSchedule } from "@/lib/payments";

interface BookingResponse {
  booking: BookingRecord;
  paymentSchedule: PaymentSchedule;
  checkoutDraft: CheckoutSessionDraft | null;
}

function getDefaultFutureDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 35);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function BookingForm() {
  const searchParams = useSearchParams();
  const initialShowSlug = searchParams.get("spectacle") ?? "";
  const initialDate = searchParams.get("date") ?? getDefaultFutureDate();

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [eventType, setEventType] = useState("entreprise");
  const [eventDate, setEventDate] = useState(initialDate);
  const [location, setLocation] = useState("");
  const [attendees, setAttendees] = useState("300-1000");
  const [budgetRange, setBudgetRange] = useState("25k-60k");
  const [showSlug, setShowSlug] = useState(initialShowSlug);
  const [details, setDetails] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingResponse | null>(
    null
  );

  useEffect(() => {
    const paramShow = searchParams.get("spectacle");
    const paramDate = searchParams.get("date");
    if (paramShow && getShowBySlug(paramShow)) {
      setShowSlug(paramShow);
    }
    if (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)) {
      setEventDate(paramDate);
    }
  }, [searchParams]);

  const selectedShow = useMemo(
    () => (showSlug ? getShowBySlug(showSlug) : undefined),
    [showSlug]
  );

  const indicativeDeposit = useMemo(() => {
    if (!selectedShow?.priceFromEur) return null;
    return Math.round(selectedShow.priceFromEur * 0.3);
  }, [selectedShow]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const payload = {
      source: "booking_page" as const,
      fullName,
      companyName,
      email,
      phone,
      eventType,
      eventDate,
      location,
      attendees,
      budgetRange,
      showSlug,
      details,
    };

    const clientCheck = bookingSchema.safeParse(payload);
    if (!clientCheck.success) {
      setFieldErrors(clientCheck.error.flatten().fieldErrors);
      setServerError("Veuillez vérifier les champs indiqués ci-dessous.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await response.json();
      if (!response.ok) {
        if (json.fieldErrors) {
          setFieldErrors(json.fieldErrors);
        }
        setServerError(
          json.error || "Une erreur est survenue lors de l'envoi de votre demande."
        );
        return;
      }

      setConfirmation(json as BookingResponse);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setServerError(
        "Impossible de joindre le serveur. Veuillez réessayer dans quelques instants."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    const { booking, paymentSchedule, checkoutDraft } = confirmation;
    const eventTypeLabel =
      EVENT_TYPE_OPTIONS.find((e) => e.value === booking.eventType)?.label ??
      booking.eventType;
    const budgetLabel =
      BUDGET_OPTIONS.find((b) => b.value === booking.budgetRange)?.label ??
      booking.budgetRange;
    const attendeeLabel =
      ATTENDEE_OPTIONS.find((a) => a.value === booking.attendees)?.label ??
      booking.attendees;

    return (
      <div
        data-testid="booking-confirmation"
        className="glass-panel mx-auto max-w-3xl rounded-3xl p-7 sm:p-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                Demande enregistrée
              </p>
              <h2 className="mt-0.5 font-display text-2xl font-semibold text-white">
                Merci {booking.fullName}, votre dossier est ouvert.
              </h2>
            </div>
          </div>

          <div className="rounded-2xl border border-violet-400/35 bg-violet-500/12 px-4 py-2.5 text-right">
            <p className="text-[0.65rem] uppercase tracking-[0.18em] text-violet-200">
              Référence dossier
            </p>
            <p
              data-testid="booking-reference"
              className="font-mono text-lg font-semibold text-white"
            >
              {booking.reference}
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-slate-300">
          Un producteur NOCTILIS analyse dès à présent la faisabilité technique
          de votre site ainsi que la disponibilité des équipes artistiques. Vous
          recevrez une proposition chiffrée détaillée par e-mail à{" "}
          <strong className="text-white">{booking.email}</strong> sous 24 heures
          ouvrées.
        </p>

        <dl className="mt-7 grid gap-4 rounded-2xl border border-white/10 bg-[#070912] p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-400">Spectacle sélectionné</dt>
            <dd className="mt-0.5 font-semibold text-white">
              {booking.showTitle ?? "Recommandation sur mesure Noctilis"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Type d&apos;événement</dt>
            <dd className="mt-0.5 font-medium text-white">{eventTypeLabel}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Date souhaitée</dt>
            <dd className="mt-0.5 font-mono font-medium text-white">
              {booking.eventDate}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Lieu / Ville</dt>
            <dd className="mt-0.5 font-medium text-white">
              {booking.location}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Participants estimés</dt>
            <dd className="mt-0.5 font-medium text-white">{attendeeLabel}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Enveloppe budgétaire</dt>
            <dd className="mt-0.5 font-medium text-white">{budgetLabel}</dd>
          </div>
        </dl>

        {paymentSchedule.depositAmountEur !== null && checkoutDraft && (
          <div className="mt-6 rounded-2xl border border-sky-400/25 bg-sky-500/[0.06] p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-sky-300">
              <CreditCard className="h-4 w-4" />
              <span>Échéancier prévisionnel (Stripe Ready)</span>
            </div>
            <p className="mt-2 text-sm text-slate-200">
              Acompte indicatif ({paymentSchedule.depositRatePercent} %) :{" "}
              <strong className="font-mono text-white">
                {paymentSchedule.depositAmountEur.toLocaleString("fr-FR")} €
              </strong>{" "}
              · Solde à J-{paymentSchedule.balanceDueDaysBeforeEvent}.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {checkoutDraft.nextActionLabel} — aucun prélèvement n&apos;est
              effectué à ce stade.
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/spectacles"
            className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <span>Retour au catalogue</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setDetails("");
            }}
            className="btn-secondary rounded-full px-5 py-3 text-sm font-semibold"
          >
            Créer une nouvelle demande
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      {/* Formulaire */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="glass-panel rounded-3xl p-6 sm:p-9 lg:col-span-8"
      >
        <div className="border-b border-white/10 pb-6">
          <h2 className="font-display text-2xl font-semibold text-white">
            Votre projet de spectacle
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Remplissez les informations ci-dessous pour recevoir un devis précis
            et poser une option sans engagement sur la date souhaitée.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="mt-7 space-y-6">
          {/* Spectacle sélectionné */}
          <div>
            <label
              htmlFor="booking-show"
              className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
            >
              Spectacle sélectionné
            </label>
            <select
              id="booking-show"
              name="showSlug"
              value={showSlug}
              onChange={(e) => setShowSlug(e.target.value)}
              className="input-dark h-12 w-full rounded-xl px-4 text-sm"
            >
              <option value="">
                Je souhaite une recommandation sur mesure Noctilis
              </option>
              {SHOWS.map((show) => (
                <option key={show.slug} value={show.slug}>
                  {show.title} — {show.categoryLabel} ({show.priceLabel})
                </option>
              ))}
            </select>
          </div>

          {/* Coordonnées */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="booking-fullname"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Nom et prénom *
              </label>
              <input
                id="booking-fullname"
                name="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex. Camille Laurent"
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              />
              {fieldErrors.fullName && (
                <p className="mt-1.5 text-xs text-rose-300">
                  {fieldErrors.fullName[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-company"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Entreprise / Organisation (optionnel)
              </label>
              <input
                id="booking-company"
                name="companyName"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex. Maison Lumière ou Ville de Lyon"
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="booking-email"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Adresse e-mail *
              </label>
              <input
                id="booking-email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="camille@entreprise.fr"
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-rose-300">
                  {fieldErrors.email[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-phone"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Téléphone *
              </label>
              <input
                id="booking-phone"
                name="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+33 6 12 34 56 78"
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              />
              {fieldErrors.phone && (
                <p className="mt-1.5 text-xs text-rose-300">
                  {fieldErrors.phone[0]}
                </p>
              )}
            </div>
          </div>

          {/* Détails de l'événement */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="booking-event-type"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Type d&apos;événement *
              </label>
              <select
                id="booking-event-type"
                name="eventType"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              >
                {EVENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="booking-date"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Date souhaitée *
              </label>
              <input
                id="booking-date"
                name="eventDate"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              />
              {fieldErrors.eventDate && (
                <p className="mt-1.5 text-xs text-rose-300">
                  {fieldErrors.eventDate[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-location"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Lieu ou ville de l&apos;événement *
              </label>
              <input
                id="booking-location"
                name="location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex. Château de Chantilly, Cannes, Paris 8e..."
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              />
              {fieldErrors.location && (
                <p className="mt-1.5 text-xs text-rose-300">
                  {fieldErrors.location[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-attendees"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
              >
                Nombre approximatif de participants *
              </label>
              <select
                id="booking-attendees"
                name="attendees"
                value={attendees}
                onChange={(e) => setAttendees(e.target.value)}
                className="input-dark h-12 w-full rounded-xl px-4 text-sm"
              >
                {ATTENDEE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="booking-budget"
              className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
            >
              Budget envisagé *
            </label>
            <select
              id="booking-budget"
              name="budgetRange"
              value={budgetRange}
              onChange={(e) => setBudgetRange(e.target.value)}
              className="input-dark h-12 w-full rounded-xl px-4 text-sm"
            >
              {BUDGET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="booking-details"
              className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-300"
            >
              Informations complémentaires
            </label>
            <textarea
              id="booking-details"
              name="details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Précisez vos envies créatives, contraintes du lieu (intérieur/extérieur, hauteur, horaire), présence d'un logo ou d'une musique spécifique..."
              className="input-dark w-full rounded-xl p-4 text-sm leading-relaxed"
            />
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-400">
              Demande gratuite et sans engagement. Données traitées en toute
              confidentialité.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-7 py-3.5 text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                <>
                  <span>Envoyer ma demande de devis</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Colonne récapitulatif & disponibilités */}
      <aside className="space-y-6 lg:col-span-4">
        {selectedShow ? (
          <div className="glass-panel overflow-hidden rounded-3xl">
            <div className="relative aspect-[16/10] w-full bg-[#090b13]">
              <Image
                src={selectedShow.coverImage}
                alt={selectedShow.title}
                fill
                sizes="(max-width: 1024px) 100vw, 400px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090b13] via-transparent to-transparent" />
              <span className="absolute top-3 left-3 rounded-full border border-white/15 bg-[#05060a]/75 px-3 py-1 text-[0.7rem] font-medium text-violet-200 backdrop-blur-md">
                {selectedShow.categoryLabel}
              </span>
            </div>
            <div className="p-5">
              <h3 className="font-display text-xl font-semibold text-white">
                {selectedShow.title}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                {selectedShow.subtitle}
              </p>

              <div className="mt-4 space-y-2 border-y border-white/[0.08] py-3.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-violet-400" />
                  <span>Durée : {selectedShow.durationLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-sky-400" />
                  <span>Public : {selectedShow.audienceLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-violet-400" />
                  <span>{selectedShow.coverageZone}</span>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-xs text-slate-400">Tarif indicatif</span>
                <span className="font-mono text-base font-semibold text-white">
                  {selectedShow.priceLabel}
                </span>
              </div>
              {indicativeDeposit && (
                <p className="mt-1.5 text-[0.72rem] text-sky-300/90">
                  Acompte prévisionnel 30 % à validation :{" "}
                  {indicativeDeposit.toLocaleString("fr-FR")} €
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-white">
              Accompagnement sur mesure
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Vous hésitez entre un show de drones, un mapping architectural ou
              une scénographie laser ? Indiquez votre lieu et votre budget :
              nous vous soumettons 2 à 3 concepts comparés.
            </p>
          </div>
        )}

        <AvailabilityPreview
          showSlug={showSlug || "constellation-imperiale"}
          selectedDate={eventDate}
          onSelectDate={(date) => setEventDate(date)}
          compact
        />

        <div className="glass-panel rounded-2xl p-5 text-xs text-slate-300 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-sky-400" />
            <span>Engagements Noctilis</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Étude de faisabilité offerte, gestion intégrale des autorisations
            réglementaires et option de réservation sécurisée avant paiement
            d&apos;acompte.
          </p>
        </div>
      </aside>
    </div>
  );
}
