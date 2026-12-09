"use client";

import React from "react";
import { BUDGET_OPTIONS } from "@/lib/validation";

const TIERS: Record<string, { amount: string; hint: string; detail: string }> = {
  "moins-10k": { amount: "< 10 k€", hint: "Fête", detail: "Moins de 10 000 €" },
  "10k-25k": { amount: "10–25 k€", hint: "Soirée", detail: "10 000 à 25 000 €" },
  "25k-60k": { amount: "25–60 k€", hint: "Gala", detail: "25 000 à 60 000 €" },
  "60k-120k": { amount: "60–120 k€", hint: "Marque", detail: "60 000 à 120 000 €" },
  "plus-120k": { amount: "+ 120 k€", hint: "Grand format", detail: "Plus de 120 000 €" },
  "a-definir": { amount: "À voir", hint: "Ensemble", detail: "On en parle" },
};

interface BudgetPickerProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  legend?: string;
}

export function BudgetPicker({
  id,
  value,
  onChange,
  error,
  legend = "Budget",
}: BudgetPickerProps) {
  const tier = value ? TIERS[value] : undefined;

  return (
    <fieldset id={id} className="min-w-0 border-0 p-0">
      <legend id={`${id}-legend`} className="field-label">
        {legend}
      </legend>

      <div className={`budget-stage ${value ? "is-set" : ""}`}>
        <p className="budget-amount">{tier?.amount ?? "Votre enveloppe"}</p>
        <p className="budget-hint">{tier?.detail ?? "Touchez un palier"}</p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={`${id}-legend`}
        aria-invalid={error ? true : undefined}
        className="budget-rail"
      >
        {BUDGET_OPTIONS.map((option) => {
          const selected = option.value === value;
          const tile = TIERS[option.value];
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={`budget-step ${selected ? "is-active" : ""}`}
            >
              <span className="budget-step-amount">
                {tile?.amount ?? option.label}
              </span>
              <span className="budget-step-hint">{tile?.hint}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <p className="mt-2 text-sm text-rose-300" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
