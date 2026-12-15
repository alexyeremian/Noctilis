"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Visual3D } from "@/components/mia/studio/Visual3D";
import { IgnMap } from "@/components/mia/ui/IgnMap";
import { EASE_OUT, Stagger, staggerItem, TiltCard } from "@/components/mia/ui/motion";
import type { DeckEffect, DeckOp, DeckSection, DeckSectionId } from "@/lib/mia/deck";

export type SectionProps<T extends DeckSectionId> = {
  section: Extract<DeckSection, { id: T }>;
  onOps: (ops: DeckOp[]) => void;
  busy: boolean;
};

const EFFECT_LABEL: Record<DeckEffect, string> = {
  drones: "Drones",
  lasers: "Laser",
  mapping: "Mapping",
  immersif: "Immersif",
  scene: "Scène",
};

const euro = (value: number) => `${value.toLocaleString("fr-FR")} €`;

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-5">
      <p className="mia-eyebrow" style={{ color: "var(--d-1)" }}>
        {eyebrow}
      </p>
      <h3 className="mt-1 font-display text-2xl text-white sm:text-3xl">{title}</h3>
    </div>
  );
}

function Cover({ section }: SectionProps<"cover">) {
  const reduce = useReducedMotion();
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/10 px-6 py-12 sm:px-10 sm:py-16">
      <motion.div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 80% at 15% 10%, color-mix(in oklab, var(--d-1) 38%, transparent), transparent 70%), radial-gradient(50% 70% at 90% 90%, color-mix(in oklab, var(--d-2) 30%, transparent), transparent 70%), var(--d-night)",
        }}
        animate={reduce ? undefined : { scale: [1, 1.04, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <div aria-hidden className="mia-stage-grid absolute inset-0 opacity-40" />
      <div className="relative">
        <p className="mia-eyebrow" style={{ color: "var(--d-3)" }}>
          Présentation Mia Studio
        </p>
        <h2 className="mt-3 max-w-3xl font-display text-4xl leading-[1.05] text-white sm:text-6xl">{section.title}</h2>
        <p className="mt-4 max-w-xl text-lg text-slate-200/90">{section.tagline}</p>
        <dl className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {section.facts.map((fact) => (
            <div key={fact.label} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 backdrop-blur">
              <dt className="text-[0.7rem] uppercase tracking-[0.16em] text-slate-400">{fact.label}</dt>
              <dd className={`mt-1 text-sm ${fact.value === "À préciser" ? "text-slate-500" : "text-white"}`}>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Visual({ section }: SectionProps<"visual3d">) {
  return <Visual3D section={section} />;
}

function Direction({ section }: SectionProps<"direction">) {
  const swatches = [
    ["Nuit", section.colors.night],
    ["Primaire", section.colors.primary],
    ["Secondaire", section.colors.secondary],
    ["Accent", section.colors.accent],
  ] as const;
  return (
    <div className="mia-card grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <SectionTitle eyebrow="Direction artistique" title={section.label} />
        <p className="max-w-xl text-base leading-relaxed text-slate-200">{section.mood}</p>
        <Stagger className="mt-5 flex flex-wrap gap-2">
          {section.keywords.map((word) => (
            <motion.span key={word} variants={staggerItem} className="mia-chip px-3 py-1 text-sm">
              {word}
            </motion.span>
          ))}
        </Stagger>
      </div>
      <div>
        <p className="text-sm text-slate-400">Palette · {section.paletteName}</p>
        <div className="mt-3 grid grid-cols-4 gap-3">
          {swatches.map(([label, color]) => (
            <div key={label} className="text-center">
              <motion.div
                className="aspect-square rounded-2xl border border-white/15 shadow-lg"
                animate={{ backgroundColor: color }}
                transition={{ duration: 0.8, ease: EASE_OUT }}
              />
              <p className="mt-2 text-[0.7rem] text-slate-400">{label}</p>
              <p className="font-mono text-[0.7rem] text-slate-500">{color}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Shows({ section, onOps, busy }: SectionProps<"shows">) {
  return (
    <div>
      <SectionTitle eyebrow="Maquette visuelle" title={section.items.length > 0 ? "La sélection" : "Aucun spectacle retenu"} />
      <p className="mb-4 text-xs text-slate-500">
        Ces titres servent à imaginer le spectacle. Les entreprises réelles sont celles que Mia affiche depuis l'annuaire.
      </p>
      {section.items.length === 0 ? (
        <p className="text-sm text-slate-400">Ajoutez un effet depuis la barre d'outils, ou demandez-le à Mia.</p>
      ) : (
        <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {section.items.map((show) => (
            <TiltCard key={show.slug} className="overflow-hidden">
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={show.image}
                  alt={show.title}
                  fill
                  sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 90vw"
                  className="object-cover transition duration-700 group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05060b] via-transparent to-transparent" />
                <span
                  className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[0.7rem] font-medium text-[#05060b]"
                  style={{ background: "var(--d-3)" }}
                >
                  {EFFECT_LABEL[show.effect]}
                </span>
              </div>
              <div className="space-y-2 p-4">
                <h4 className="font-display text-lg text-white">{show.title}</h4>
                <p className="text-sm text-slate-400">{show.subtitle}</p>
                <p className="text-sm text-white">{show.priceLabel}</p>
                <p className="text-xs text-slate-500">
                  {show.providerName} · {show.duration} · {show.setting}
                </p>
                <div className="flex gap-2 pt-1">
                  <Link href={`/spectacles/${show.slug}`} className="mia-chip px-3 py-1 text-xs">
                    Fiche
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onOps([{ op: "remove_show", slug: show.slug }])}
                    className="mia-chip px-3 py-1 text-xs disabled:opacity-40"
                  >
                    Retirer
                  </button>
                </div>
              </div>
            </TiltCard>
          ))}
        </Stagger>
      )}
    </div>
  );
}

function Place({ section }: SectionProps<"place">) {
  return (
    <div className="mia-card grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.5fr_1fr]">
      <div className="min-h-[16rem]">
        {section.status === "located" && section.lat !== null && section.lng !== null ? (
          <IgnMap
            points={[{ id: "lieu", name: section.label, lat: section.lat, lng: section.lng }]}
            selectedId="lieu"
            className="h-72 sm:h-80"
            label={`Carte IGN : ${section.label}`}
          />
        ) : (
          <div className="flex h-72 items-center justify-center rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-slate-400">
            {section.label}
          </div>
        )}
      </div>
      <div>
        <SectionTitle eyebrow="Lieu" title={section.status === "located" ? section.label : "À préciser"} />
        <p className="text-sm text-slate-300">{section.source}</p>
        <ul className="mt-4 space-y-2 text-sm text-slate-400">
          {section.reminders.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Moodboard({ section }: SectionProps<"moodboard">) {
  if (section.images.length === 0) return null;
  return (
    <div>
      <SectionTitle eyebrow="Moodboard" title="Images de référence" />
      <Stagger className="grid auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[11rem] sm:grid-cols-3">
        {section.images.map((image, index) => (
          <motion.figure
            key={`${image.src}-${index}`}
            variants={staggerItem}
            className={`group relative overflow-hidden rounded-2xl border border-white/10 ${index === 0 ? "row-span-2" : ""}`}
          >
            <Image src={image.src} alt={image.alt} fill sizes="(min-width: 640px) 30vw, 45vw" className="object-cover transition duration-700 group-hover:scale-[1.05]" />
            <div
              aria-hidden
              className="absolute inset-0 mix-blend-color opacity-35 transition-opacity duration-500 group-hover:opacity-10"
              style={{ background: "linear-gradient(135deg, var(--d-1), var(--d-2))" }}
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-xs text-slate-200 opacity-0 transition group-hover:opacity-100">
              {image.caption}
            </figcaption>
          </motion.figure>
        ))}
      </Stagger>
      <p className="mt-3 text-xs text-slate-500">Images du catalogue NOCTILIS, teintées par la palette. Ce ne sont pas des réalisations de ce projet.</p>
    </div>
  );
}

function Budget({ section }: SectionProps<"budget">) {
  const reduce = useReducedMotion();
  const scale = Math.max(section.knownTotalEur, section.budgetEur ?? 0, 1);
  const tone =
    section.status === "over" ? "text-rose-300" : section.status === "inside" ? "text-emerald-300" : "text-slate-300";
  return (
    <div className="mia-card p-6 sm:p-8">
      <SectionTitle eyebrow={section.mode === "econome" ? "Budget · version économe" : "Budget indicatif"} title="Prix d'appel du catalogue" />
      <div className="space-y-4">
        {section.lines.map((line, index) => (
          <div key={line.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-slate-200">{line.label}</span>
              <span className={line.amountEur === null ? "text-slate-500" : "text-white"}>
                {line.amountEur === null ? "Sur devis" : `dès ${euro(line.amountEur)}`}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/[0.05]">
              {line.amountEur === null ? (
                <div className="mia-unknown-bar h-full w-full" title="Montant non publié" />
              ) : (
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: "linear-gradient(90deg, var(--d-1), var(--d-2))" }}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${(line.amountEur / scale) * 100}%` }}
                  transition={{ duration: 0.9, ease: EASE_OUT, delay: index * 0.08 }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
      {section.budgetEur !== null ? (
        <BudgetGauge known={section.knownTotalEur} budget={section.budgetEur} unknown={section.unknownCount} />
      ) : null}
      <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Connu</p>
          <p className="mt-1 font-display text-2xl text-white">{euro(section.knownTotalEur)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Sur devis</p>
          <p className="mt-1 font-display text-2xl text-white">{section.unknownCount}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Budget indiqué</p>
          <p className="mt-1 font-display text-2xl text-white">{section.budgetEur === null ? "—" : euro(section.budgetEur)}</p>
        </div>
      </div>
      <p className={`mt-4 text-sm ${tone}`}>{section.note}</p>
    </div>
  );
}

/** Part du budget déjà engagée par les prix d'appel connus. Les spectacles sur devis restent hors jauge. */
function BudgetGauge({ known, budget, unknown }: { known: number; budget: number; unknown: number }) {
  const reduce = useReducedMotion();
  const ratio = budget > 0 ? known / budget : 0;
  const shown = Math.min(ratio, 1);
  const over = ratio > 1;
  return (
    <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
      <svg viewBox="0 0 200 116" className="w-56 shrink-0" role="img" aria-label={`${Math.round(ratio * 100)} % du budget engagé par les prix connus`}>
        <defs>
          <linearGradient id="mia-gauge" x1="0" x2="1">
            <stop offset="0%" stopColor="var(--d-1)" />
            <stop offset="100%" stopColor={over ? "#fb7185" : "var(--d-2)"} />
          </linearGradient>
        </defs>
        <path d="M 16 100 A 84 84 0 0 1 184 100" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" strokeLinecap="round" />
        <motion.path
          d="M 16 100 A 84 84 0 0 1 184 100"
          fill="none"
          stroke="url(#mia-gauge)"
          strokeWidth="14"
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: Math.max(shown, 0.001) }}
          transition={{ duration: 1.1, ease: EASE_OUT }}
        />
        <text x="100" y="92" textAnchor="middle" className="fill-white font-display" fontSize="28">
          {Math.round(ratio * 100)} %
        </text>
        <text x="100" y="110" textAnchor="middle" fill="#94a3b8" fontSize="10">
          du budget, prix connus
        </text>
      </svg>
      <p className="text-sm text-slate-300">
        {over
          ? `Les prix d'appel connus dépassent le budget de ${euro(known - budget)}.`
          : `Reste ${euro(budget - known)} avant d'atteindre le budget indiqué.`}
        {unknown > 0 ? ` ${unknown} spectacle${unknown > 1 ? "s" : ""} sur devis n'${unknown > 1 ? "y sont" : "y est"} pas compté${unknown > 1 ? "s" : ""}.` : ""}
      </p>
    </div>
  );
}

function Planning({ section }: SectionProps<"planning">) {
  if (section.steps.length === 0) return null;
  return (
    <div>
      <SectionTitle eyebrow="Planning indicatif" title="Du feu vert au spectacle" />
      <Stagger className="relative space-y-4 pl-6">
        <span aria-hidden className="absolute bottom-2 left-[0.45rem] top-2 w-px" style={{ background: "linear-gradient(var(--d-1), var(--d-2), transparent)" }} />
        {section.steps.map((step, index) => (
          <motion.div key={`${step.label}-${index}`} variants={staggerItem} className="relative">
            <span aria-hidden className="absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#05060b]" style={{ background: "var(--d-1)" }} />
            <p className="text-xs uppercase tracking-[0.14em]" style={{ color: "var(--d-3)" }}>
              {step.when}
            </p>
            <p className="mt-0.5 text-sm text-white">{step.label}</p>
            <p className="text-sm text-slate-400">{step.detail}</p>
          </motion.div>
        ))}
      </Stagger>
      <p className="mt-4 text-xs text-slate-500">Délais et montages tirés du catalogue. Aucune date n'est réservée.</p>
    </div>
  );
}

function Constraints({ section }: SectionProps<"constraints">) {
  return (
    <div className="mia-card p-6 sm:p-8">
      <SectionTitle eyebrow="Contraintes" title="Ce qu'il faut prévoir" />
      <div className="grid gap-5 sm:grid-cols-2">
        {section.groups.map((group) => (
          <div key={group.title}>
            <p className="text-sm text-white">{group.title}</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-400">
              {group.specs.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <ul className="mt-6 space-y-1 border-t border-white/10 pt-4 text-sm text-slate-300">
        {section.reminders.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Un composant par type de section. Ajouter une section = un type dans deck.ts + une entrée ici. */
export const SECTION_RENDERERS: { [K in DeckSectionId]: (props: SectionProps<K>) => React.ReactNode } = {
  cover: Cover,
  visual3d: Visual,
  direction: Direction,
  shows: Shows,
  place: Place,
  moodboard: Moodboard,
  budget: Budget,
  planning: Planning,
  constraints: Constraints,
};

export const SECTION_LABELS: Record<DeckSectionId, string> = {
  cover: "Couverture",
  visual3d: "Visualisation 3D",
  direction: "Direction",
  shows: "Spectacles",
  place: "Lieu",
  moodboard: "Moodboard",
  budget: "Budget",
  planning: "Planning",
  constraints: "Contraintes",
};
