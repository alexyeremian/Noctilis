"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { SHOWS } from "@/data/shows";
import {
  ATTENDEE_OPTIONS,
  BUDGET_OPTIONS,
  bookingSchema,
} from "@/lib/validation";
import type { BookingRecord } from "@/lib/types";

const ENTERPRISE_EVENT_TYPES = [
  { value: "entreprise", label: "Convention / séminaire d'entreprise" },
  { value: "lancement-produit", label: "Lancement de produit & keynote" },
  { value: "inauguration", label: "Inauguration / anniversaire de marque" },
  { value: "festival", label: "Festival / grand rassemblement" },
  { value: "collectivite", label: "Événement municipal / collectivité" },
  { value: "gala-prive", label: "Dîner de gala / clientèle VIP" },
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
                Brief Grands Comptes reçu
              </p>
              <h3 className="font-display text-2xl font-semibold text-white">
                Demande transmise au pôle Production Pro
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
          est prise en charge par un directeur de production dédié. Un premier
          retour technique & budgétaire vous parviendra sous 24h ouvrées.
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
      <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
        <Building2 className="h-4 w-4 text-violet-400" />
        <span>Cellule Grands Comptes & Collectivités</span>
      </div>
      <h3 className="mt-2 font-display text-2xl font-semibold text-white">
        Demander un devis professionnel
      </h3>
      <p className="mt-1.5 text-sm text-slate-400">
        Réponse dédiée incluant étude de faisabilité, rétroplanning technique et
        options de personnalisation de marque.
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
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Société / Collectivité / Agence *
          </label>
          <input
            id="ent-company"
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Ex. Groupe Horizon ou Métropole de Nice"
            className="input-dark h-11 w-full rounded-xl px-4 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="ent-fullname"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Nom et prénom *
          </label>
          <input
            id="ent-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ex. Marc Delacroix"
            className="input-dark h-11 w-full rounded-xl px-4 text-sm"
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
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            E-mail professionnel *
          </label>
          <input
            id="ent-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="m.delacroix@organisation.fr"
            className="input-dark h-11 w-full rounded-xl px-4 text-sm"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-rose-300">{fieldErrors.email[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="ent-phone"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Ligne directe *
          </label>
          <input
            id="ent-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+33 1 42 68 00 00"
            className="input-dark h-11 w-full rounded-xl px-4 text-sm"
          />
          {fieldErrors.phone && (
            <p className="mt-1 text-xs text-rose-300">{fieldErrors.phone[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="ent-type"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Nature de l&apos;événement *
          </label>
          <select
            id="ent-type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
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
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Date pressentie *
          </label>
          <input
            id="ent-date"
            type="date"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="ent-location"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Ville / Site d&apos;accueil *
          </label>
          <input
            id="ent-location"
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ex. Paris La Défense, Palais des Festivals..."
            className="input-dark h-11 w-full rounded-xl px-4 text-sm"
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
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Audience attendue *
          </label>
          <select
            id="ent-attendees"
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
          >
            {ATTENDEE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="ent-budget"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Enveloppe budgétaire *
          </label>
          <select
            id="ent-budget"
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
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
            htmlFor="ent-show"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Format envisagé
          </label>
          <select
            id="ent-show"
            value={showSlug}
            onChange={(e) => setShowSlug(e.target.value)}
            className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
          >
            <option value="">Dispositif multi-spectacles sur mesure</option>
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
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300"
          >
            Cahier des charges & enjeux de communication
          </label>
          <textarea
            id="ent-details"
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Objectifs de marque, contraintes d'exploitation, appel d'offres, captation média ou synchronisation avec vos temps forts..."
            className="input-dark w-full rounded-xl p-4 text-sm"
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <p className="text-xs text-slate-400">
          Signature NDA disponible sur simple demande dès le premier échange.
        </p>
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
              <span>Recevoir une proposition pro</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
