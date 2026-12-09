"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { BudgetPicker } from "@/components/forms/BudgetPicker";
import { BUDGET_OPTIONS, contactSchema } from "@/lib/validation";
import type { ContactRecord } from "@/lib/types";

const DISCIPLINES = [
  { id: "drones", label: "Drones lumineux" },
  { id: "lasers", label: "Lasers" },
  { id: "mapping", label: "Mapping" },
  { id: "immersif", label: "Immersif" },
  { id: "robotique", label: "Robotique" },
  { id: "pyro", label: "Pyrotechnie" },
] as const;

export function ProposeForm() {
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [city, setCity] = useState("");
  const [budgetRange, setBudgetRange] = useState("10k-25k");
  const [pitch, setPitch] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentRecord, setSentRecord] = useState<ContactRecord | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const extra: Record<string, string[]> = {};
    if (!discipline) {
      extra.discipline = ["Choisissez une discipline."];
    }
    if (city.trim().length < 2) {
      extra.city = ["Indiquez votre ville."];
    }

    const disciplineLabel =
      DISCIPLINES.find((item) => item.id === discipline)?.label ?? discipline;
    const budgetLabel =
      BUDGET_OPTIONS.find((option) => option.value === budgetRange)?.label ??
      budgetRange;

    const subject = disciplineLabel
      ? `Proposition · ${disciplineLabel}`
      : "Proposition de spectacle";
    const message = [
      disciplineLabel ? `Discipline : ${disciplineLabel}` : "",
      city.trim() ? `Ville : ${city.trim()}` : "",
      budgetLabel ? `À partir de : ${budgetLabel}` : "",
      "",
      pitch.trim(),
    ]
      .filter((line, index, all) => line !== "" || all[index - 1] !== "")
      .join("\n")
      .trim();

    const payload = {
      fullName,
      organization,
      email,
      phone,
      subject,
      message: pitch.trim(),
    };

    const parsed = contactSchema.safeParse({ ...payload, message: pitch.trim() });
    if (!parsed.success || Object.keys(extra).length > 0 || message.length > 3000) {
      setFieldErrors({
        ...(parsed.success ? {} : parsed.error.flatten().fieldErrors),
        ...extra,
        ...(message.length > 3000
          ? {
              message: ["Votre message ne peut pas dépasser 3 000 caractères."],
            }
          : {}),
      });
      setServerError("Veuillez vérifier les champs signalés.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, subject, message }),
      });
      const json = await response.json();
      if (!response.ok) {
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        setServerError(json.error || "Impossible d'envoyer votre proposition.");
        return;
      }
      setSentRecord(json.contact as ContactRecord);
    } catch {
      setServerError("Connexion interrompue. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sentRecord) {
    return (
      <div
        data-testid="propose-confirmation"
        className="glass-panel rounded-3xl p-7 sm:p-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Proposition reçue
              </p>
              <h2 className="font-display text-xl font-semibold text-white">
                Merci {sentRecord.fullName}. On revient vers vous.
              </h2>
            </div>
          </div>
          <span
            data-testid="propose-reference"
            className="rounded-xl border border-violet-400/35 bg-violet-500/12 px-3.5 py-2 font-mono text-sm font-semibold text-white"
          >
            {sentRecord.reference}
          </span>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="glass-panel rounded-3xl p-6 sm:p-9"
    >
      <h2 className="font-display text-2xl font-semibold text-white">
        Votre spectacle
      </h2>
      <p className="mt-1.5 text-sm text-slate-400">
        Discipline, ville, tarif de départ. On vous répond sous 24 h.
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

      <div className="mt-6 space-y-5">
        <fieldset className="border-0 p-0">
          <legend className="field-label">Discipline</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {DISCIPLINES.map((item) => {
              const active = discipline === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDiscipline(item.id)}
                  className={`choice-chip ${active ? "is-active" : ""}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          {fieldErrors.discipline && (
            <p className="mt-2 text-sm text-rose-300">
              {fieldErrors.discipline[0]}
            </p>
          )}
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="propose-name" className="field-label">
              Nom
            </label>
            <input
              id="propose-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Camille Laurent"
              className="field-control"
              autoComplete="name"
            />
            {fieldErrors.fullName && (
              <p className="mt-1.5 text-sm text-rose-300">
                {fieldErrors.fullName[0]}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="propose-studio" className="field-label">
              Studio
            </label>
            <input
              id="propose-studio"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Atelier Nord"
              className="field-control"
            />
          </div>
          <div>
            <label htmlFor="propose-email" className="field-label">
              E-mail
            </label>
            <input
              id="propose-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="camille@studio.fr"
              className="field-control"
              autoComplete="email"
            />
            {fieldErrors.email && (
              <p className="mt-1.5 text-sm text-rose-300">
                {fieldErrors.email[0]}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="propose-phone" className="field-label">
              Téléphone
            </label>
            <input
              id="propose-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+33 6 12 34 56 78"
              className="field-control"
              autoComplete="tel"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="propose-city" className="field-label">
              Ville
            </label>
            <input
              id="propose-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lyon"
              className="field-control"
            />
            {fieldErrors.city && (
              <p className="mt-1.5 text-sm text-rose-300">{fieldErrors.city[0]}</p>
            )}
          </div>
        </div>

        <BudgetPicker
          id="propose-budget"
          value={budgetRange}
          onChange={setBudgetRange}
          legend="À partir de"
        />

        <div>
          <label htmlFor="propose-pitch" className="field-label">
            Le spectacle
          </label>
          <textarea
            id="propose-pitch"
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            placeholder="Durée, effectif, intérieur ou extérieur."
            className="field-control"
          />
          {fieldErrors.message && (
            <p className="mt-1.5 text-sm text-rose-300">
              {fieldErrors.message[0]}
            </p>
          )}
        </div>

        <div className="flex justify-end border-t border-white/10 pt-5">
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Envoi…</span>
              </>
            ) : (
              <>
                <span>Proposer</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
