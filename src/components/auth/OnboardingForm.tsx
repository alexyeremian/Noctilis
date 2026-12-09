"use client";

import React, { useState } from "react";
import type { AccountRole } from "@/lib/auth/types";

const CONSUMER_KIND = [
  { id: "particulier", title: "Particulier", hint: "Une fête, un mariage, une nuit privée." },
  { id: "entreprise", title: "Entreprise", hint: "Une marque, une soirée, un lancement." },
] as const;

const CONSUMER_RHYTHM = [
  { id: "une_fois", title: "Une fois", hint: "Un seul grand soir." },
  { id: "quelques_fois", title: "Quelques fois par an", hint: "Les dates qui comptent." },
  { id: "regulierement", title: "Régulièrement", hint: "Une saison, pas un one-shot." },
] as const;

const PROVIDER_SIZE = [
  { id: "independant", title: "Indépendant / petite entreprise", hint: "Vous, et une équipe courte." },
  { id: "moyenne", title: "Entreprise moyenne", hint: "Un studio déjà rodé." },
  { id: "grande", title: "Grande entreprise", hint: "Plusieurs scènes, plusieurs villes." },
] as const;

const PROVIDER_CRAFT = [
  { id: "drones", title: "Drones" },
  { id: "lasers", title: "Lasers" },
  { id: "mapping", title: "Mapping" },
  { id: "immersif", title: "Immersif" },
  { id: "robotique", title: "Robotique" },
  { id: "pyrotechnie", title: "Pyrotechnie" },
] as const;

export function OnboardingForm({ role }: { role: AccountRole }) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const ready = first !== "" && second !== "";

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setPending(true);
    setMessage(null);
    const payload =
      role === "consumer"
        ? { role, audienceKind: first, usageFrequency: second }
        : { role, orgSize: first, discipline: second };
    try {
      const response = await fetch("/api/account/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string; redirect?: string };
      if (!response.ok || !data.redirect?.startsWith("/")) {
        setMessage(data.error ?? "Réessayez dans un instant.");
        setPending(false);
        return;
      }
      window.location.assign(data.redirect);
    } catch {
      setMessage("Réessayez dans un instant.");
      setPending(false);
    }
  }

  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/3 top-0 h-72 w-72 rounded-full bg-violet-600/20 blur-[100px]"
      />
      <form
        onSubmit={onSubmit}
        className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col justify-center px-5 py-14 sm:px-8"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-300">
          Une minute
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          {role === "consumer" ? "Pour qui est la nuit ?" : "Votre maison."}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Deux choix. Ensuite, la scène est à vous.
        </p>

        <div className="mt-8 space-y-8">
          {role === "consumer" ? (
            <>
              <ChoiceGroup
                legend="Vous êtes"
                name="audience"
                value={first}
                onChange={setFirst}
                options={CONSUMER_KIND}
              />
              <ChoiceGroup
                legend="À quel rythme ?"
                name="rhythm"
                value={second}
                onChange={setSecond}
                options={CONSUMER_RHYTHM}
              />
            </>
          ) : (
            <>
              <ChoiceGroup
                legend="Taille"
                name="size"
                value={first}
                onChange={setFirst}
                options={PROVIDER_SIZE}
              />
              <ChoiceGroup
                legend="Discipline principale"
                name="craft"
                value={second}
                onChange={setSecond}
                options={PROVIDER_CRAFT}
              />
            </>
          )}
        </div>

        {message && (
          <p role="alert" className="mt-6 text-sm text-sky-200">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={!ready || pending}
          className="btn-primary mt-8 rounded-full px-6 py-3.5 text-sm font-semibold disabled:opacity-40"
        >
          {pending ? "Ouverture…" : "Entrer"}
        </button>
      </form>
    </section>
  );
}

function ChoiceGroup({
  legend,
  name,
  value,
  onChange,
  options,
}: {
  legend: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
  options: readonly { id: string; title: string; hint?: string }[];
}) {
  return (
    <fieldset>
      <legend className="font-display text-lg text-white">{legend}</legend>
      <div className="mt-3 grid gap-2">
        {options.map((option) => {
          const checked = value === option.id;
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3.5 transition ${
                checked
                  ? "border-violet-400/70 bg-violet-500/15 shadow-[0_0_32px_-16px_rgba(139,92,246,0.95)]"
                  : "border-white/10 bg-white/[0.03] hover:border-white/20"
              }`}
            >
              <input
                type="checkbox"
                name={name}
                value={option.id}
                checked={checked}
                onChange={() => onChange(checked ? "" : option.id)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-violet-400"
              />
              <span>
                <span className="block text-sm font-semibold text-white">{option.title}</span>
                {option.hint ? (
                  <span className="mt-0.5 block text-xs text-slate-400">{option.hint}</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
