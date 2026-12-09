"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { SHOWS } from "@/data/shows";
import { BudgetPicker } from "@/components/forms/BudgetPicker";
import {
  ATTENDEE_OPTIONS,
  bookingSchema,
} from "@/lib/validation";
import type { BookingRecord } from "@/lib/types";

const ENTERPRISE_EVENT_TYPES = [
  { value: "entreprise", label: "Entreprise" },
  { value: "lancement-produit", label: "Lancement" },
  { value: "inauguration", label: "Inauguration" },
  { value: "festival", label: "Festival" },
  { value: "collectivite", label: "Collectivité" },
  { value: "gala-prive", label: "Gala" },
];

function getDefaultDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 45);
  return d.toISOString().slice(0, 10);
}

export function EnterpriseQuoteForm() {
  const [companyName, setCompanyName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [eventType, setEventType] = useState("lancement-produit");
  const [eventDate, setEventDate] = useState(getDefaultDate());
  const [location, setLocation] = useState("");
  const [attendees, setAttendees] = useState("1000-5000");
  const [budgetRange, setBudgetRange] = useState("60k-120k");
  const [showSlug, setShowSlug] = useState("constellation-imperiale");
  const [details, setDetails] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<BookingRecord | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const payload = {
      source: "enterprise_page" as const,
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

    const parsed = bookingSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setServerError("Veuillez compléter les champs requis avant validation.");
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
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        setServerError(
          json.error || "Impossible d'enregistrer votre demande professionnelle."
        );
        return;
      }

      setCreatedBooking(json.booking as BookingRecord);
    } catch {
      setServerError("Erreur réseau momentanée. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  if (createdBooking) {
    return (
      <div
        data-testid="enterprise-confirmation"
        className="glass-panel rounded-3xl p-7 sm:p-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                Demande reçue
              </p>
              <h3 className="font-display text-2xl font-semibold text-white">
                Votre devis est en cours.
              </h3>
            </div>
          </div>

          <div className="rounded-xl border border-violet-400/35 bg-violet-500/12 px-4 py-2 text-right">
            <p className="text-[0.65rem] uppercase tracking-[0.18em] text-violet-200">
              Référence
            </p>
            <p
              data-testid="enterprise-reference"
              className="font-mono text-base font-semibold text-white"
            >
              {createdBooking.reference}
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-300">
          Merci{" "}
          <strong className="text-white">{createdBooking.fullName}</strong>
          {createdBooking.companyName ? ` (${createdBooking.companyName})` : ""}.
          Votre demande pour{" "}
          <strong className="text-white">{createdBooking.location}</strong> le{" "}
          <span className="font-mono text-white">
            {createdBooking.eventDate}
          </span>{" "}
          est bien enregistrée. Réponse sous 24 h.
        </p>

        <button
          type="button"
          onClick={() => {
            setCreatedBooking(null);
            setDetails("");
          }}
          className="btn-secondary mt-6 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          Soumettre un autre projet professionnel
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="glass-panel rounded-3xl p-6 sm:p-9"
    >
      <h3 className="font-display text-2xl font-semibold text-white">
        Devis entreprise
      </h3>
      <p className="mt-1.5 text-sm text-slate-400">
        Convention, lancement, ville. Réponse sous 24 h.
      </p>

      {serverError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="ent-company"
            className="field-label"
          >
            Société
          </label>
          <input
            id="ent-company"
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Ex. Groupe Horizon ou Métropole de Nice"
            className="field-control"
          />
        </div>

        <div>
          <label
            htmlFor="ent-fullname"
            className="field-label"
          >
            Nom
          </label>
          <input
            id="ent-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ex. Marc Delacroix"
            className="field-control"
          />
          {fieldErrors.fullName && (
            <p className="mt-1 text-xs text-rose-300">
              {fieldErrors.fullName[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="ent-email"
            className="field-label"
          >
            E-mail
          </label>
          <input
            id="ent-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="m.delacroix@organisation.fr"
            className="field-control"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-rose-300">{fieldErrors.email[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="ent-phone"
            className="field-label"
          >
            Téléphone
          </label>
          <input
            id="ent-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+33 1 42 68 00 00"
            className="field-control"
          />
          {fieldErrors.phone && (
            <p className="mt-1 text-xs text-rose-300">{fieldErrors.phone[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="ent-type"
            className="field-label"
          >
            Occasion
          </label>
          <select
            id="ent-type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="field-control"
          >
            {ENTERPRISE_EVENT_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="ent-date"
            className="field-label"
          >
            Date
          </label>
          <input
            id="ent-date"
            type="date"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="field-control"
          />
        </div>

        <div>
          <label
            htmlFor="ent-location"
            className="field-label"
          >
            Lieu *
          </label>
          <input
            id="ent-location"
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ville ou lieu"
            className="field-control"
          />
          {fieldErrors.location && (
            <p className="mt-1 text-xs text-rose-300">
              {fieldErrors.location[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="ent-attendees"
            className="field-label"
          >
            Public *
          </label>
          <select
            id="ent-attendees"
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            className="field-control"
          >
            {ATTENDEE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <BudgetPicker
            id="ent-budget"
            value={budgetRange}
            onChange={setBudgetRange}
            error={fieldErrors.budgetRange?.[0]}
            legend="Budget"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="ent-show"
            className="field-label"
          >
            Spectacle
          </label>
          <select
            id="ent-show"
            value={showSlug}
            onChange={(e) => setShowSlug(e.target.value)}
            className="field-control"
          >
            <option value="">Pas encore choisi</option>
            {SHOWS.map((show) => (
              <option key={show.slug} value={show.slug}>
                {show.title} ({show.categoryLabel})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="ent-details"
            className="field-label"
          >
            Précisions
          </label>
          <textarea
            id="ent-details"
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Marque, contraintes du lieu, horaire…"
            className="field-control"
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <p className="text-xs text-slate-400">Gratuit. Facturation professionnelle.</p>
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Transmission...</span>
            </>
          ) : (
            <>
              <span>Envoyer</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
