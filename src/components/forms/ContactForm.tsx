"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
} from "lucide-react";
import { BudgetPicker } from "@/components/forms/BudgetPicker";
import { BUDGET_OPTIONS, contactSchema } from "@/lib/validation";
import type { ContactRecord } from "@/lib/types";

const SUBJECT_OPTIONS = [
  "Choisir un spectacle",
  "Faisabilité d'un lieu",
  "Presse",
  "Autre",
];

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [budgetRange, setBudgetRange] = useState("");
  const [message, setMessage] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentRecord, setSentRecord] = useState<ContactRecord | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const budgetLabel = BUDGET_OPTIONS.find(
      (option) => option.value === budgetRange
    )?.label;
    const messageOut = budgetLabel
      ? `Budget : ${budgetLabel}\n\n${message}`
      : message;

    const payload = {
      fullName,
      organization,
      email,
      phone,
      subject,
      message,
    };

    const parsed = contactSchema.safeParse(payload);
    if (!parsed.success || messageOut.length > 3000) {
      setFieldErrors(
        parsed.success
          ? {
              message: [
                "Votre message ne peut pas dépasser 3 000 caractères.",
              ],
            }
          : parsed.error.flatten().fieldErrors
      );
      setServerError("Veuillez vérifier les champs signalés.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, message: messageOut }),
      });

      const json = await response.json();
      if (!response.ok) {
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        setServerError(
          json.error || "Impossible d'envoyer votre message pour le moment."
        );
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
        data-testid="contact-confirmation"
        className="glass-panel rounded-3xl p-7 sm:p-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Message envoyé
              </p>
              <h2 className="font-display text-xl font-semibold text-white">
                Merci {sentRecord.fullName}, nous revenons vers vous rapidement.
              </h2>
            </div>
          </div>

          <span
            data-testid="contact-reference"
            className="rounded-xl border border-violet-400/35 bg-violet-500/12 px-3.5 py-2 font-mono text-sm font-semibold text-white"
          >
            {sentRecord.reference}
          </span>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-300">
          Objet : <strong className="text-white">{sentRecord.subject}</strong>.
          Une réponse personnalisée sera adressée à{" "}
          <strong className="text-white">{sentRecord.email}</strong> sous 24
          heures ouvrées.
        </p>

        <button
          type="button"
          onClick={() => {
            setSentRecord(null);
            setMessage("");
          }}
          className="btn-secondary mt-6 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          Envoyer un autre message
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
      <h2 className="font-display text-2xl font-semibold text-white">
        Écrire
      </h2>
      <p className="mt-1.5 text-sm text-slate-400">
        Une question, un lieu, une date. Réponse sous 24 h.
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

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-fullname"
            className="field-label"
          >
            Nom
          </label>
          <input
            id="contact-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ex. Claire Moreau"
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
            htmlFor="contact-org"
            className="field-label"
          >
            Société
          </label>
          <input
            id="contact-org"
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Optionnel"
            className="field-control"
          />
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="field-label"
          >
            E-mail
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="claire@domaine.fr"
            className="field-control"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-rose-300">{fieldErrors.email[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-phone"
            className="field-label"
          >
            Téléphone
          </label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+33 6 00 00 00 00"
            className="field-control"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="contact-subject"
            className="field-label"
          >
            Objet
          </label>
          <select
            id="contact-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="field-control"
          >
            {SUBJECT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <BudgetPicker
            id="contact-budget"
            value={budgetRange}
            onChange={setBudgetRange}
            legend="Budget, si vous en avez un"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="contact-message"
            className="field-label"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Votre question"
            className="field-control"
          />
          {fieldErrors.message && (
            <p className="mt-1 text-xs text-rose-300">
              {fieldErrors.message[0]}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Envoi en cours...</span>
            </>
          ) : (
            <>
              <span>Envoyer</span>
              <Send className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
