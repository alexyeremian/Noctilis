"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SECTION_LABELS, SECTION_RENDERERS, type SectionProps } from "@/components/mia/studio/sections";
import { EASE_OUT, MiaOrb } from "@/components/mia/ui/motion";
import type { DeckOp, DeckSection, DeckSectionId, DeckView } from "@/lib/mia/deck";

export type StudioState = {
  view: DeckView;
  /** Dernière version à laquelle chaque section a changé : sert de clé de transition. */
  stamps: Partial<Record<DeckSectionId, number>>;
  changed: DeckSectionId[];
};

const QUICK: { label: string; ops: DeckOp[] }[] = [
  { label: "Plus futuriste", ops: [{ op: "set_style", style: "futuriste" }] },
  { label: "Plus élégant", ops: [{ op: "set_style", style: "elegant" }] },
  { label: "Plus festif", ops: [{ op: "set_style", style: "festif" }] },
  { label: "Version moins chère", ops: [{ op: "budget_variant", mode: "econome" }] },
  { label: "Ajouter un laser", ops: [{ op: "add_effect", effect: "lasers" }] },
  { label: "Ajouter des drones", ops: [{ op: "add_effect", effect: "drones" }] },
  { label: "Changer les couleurs", ops: [{ op: "shift_palette" }] },
];

export default function MiaStudioCanvas({
  studio,
  busy,
  notes,
  onOps,
  onCommand,
}: {
  studio: StudioState | null;
  busy: boolean;
  notes: string[];
  onOps: (ops: DeckOp[]) => void;
  onCommand: (text: string) => void;
}) {
  const reduce = useReducedMotion();
  const [command, setCommand] = useState("");

  if (!studio) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
          className="max-w-md text-center"
        >
          <div className="mx-auto w-fit">
            <MiaOrb size={64} state={busy ? "thinking" : "idle"} />
          </div>
          <h2 className="mt-6 font-display text-3xl text-white">Mia Studio</h2>
          <p className="mt-3 text-slate-300">
            Mia compose une présentation à partir de ce que vous avez dit et du catalogue : direction, spectacles, moodboard, budget,
            planning, contraintes. Ensuite, vous la modifiez en un clic ou en le demandant.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => onOps([{ op: "compose" }])}
            className="btn-primary mt-6 rounded-full px-6 py-3 text-sm disabled:opacity-50"
          >
            {busy ? "Composition…" : "Composer la présentation"}
          </button>
        </motion.div>
      </div>
    );
  }

  const palette = studio.view.palette.colors;
  const vars: Record<`--${string}`, string> = {
    "--d-night": palette.night,
    "--d-1": palette.primary,
    "--d-2": palette.secondary,
    "--d-3": palette.accent,
  };

  return (
    <motion.div
      className="relative flex h-full min-h-0 flex-col"
      initial={false}
      animate={vars}
      transition={{ duration: reduce ? 0 : 0.9, ease: EASE_OUT }}
      style={vars as React.CSSProperties}
    >
      <div className="border-b border-white/[0.06] px-4 py-3 sm:px-6">
        <div className="mia-scroll flex gap-2 overflow-x-auto pb-1">
          {QUICK.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={busy}
              onClick={() => onOps(item.ops)}
              className="mia-chip shrink-0 px-3 py-1.5 text-sm disabled:opacity-40"
            >
              {item.label}
            </button>
          ))}
        </div>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const value = command.trim();
            if (!value || busy) return;
            setCommand("");
            onCommand(value);
          }}
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">Modifier la présentation</span>
            <input
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              placeholder="« ajoute un laser », « lieu : Annecy », « budget 30 000 € », « couleurs dorées »…"
              className="input-dark w-full rounded-full px-4 py-2 text-sm"
            />
          </label>
          <button type="submit" disabled={busy || !command.trim()} className="btn-secondary shrink-0 rounded-full px-4 py-2 text-sm disabled:opacity-40">
            Appliquer
          </button>
        </form>
      </div>

      <div className="mia-scroll relative min-h-0 flex-1 overflow-y-auto" data-testid="mia-studio-canvas">
        <AnimatePresence>
          {notes.length > 0 ? (
            <motion.div
              key={notes.join("|")}
              role="status"
              aria-live="polite"
              initial={reduce ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="sticky top-3 z-20 mx-4 mt-3 rounded-2xl border border-white/10 bg-[#0a0b14]/85 px-4 py-3 text-sm text-slate-200 shadow-2xl backdrop-blur-xl sm:mx-6"
            >
              {notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>
        <div className="space-y-12 px-4 py-6 sm:px-6 sm:py-8">
          {studio.view.sections.map((section) => (
            <StudioSection
              key={section.id}
              section={section}
              stamp={studio.stamps[section.id] ?? 0}
              highlight={studio.changed.includes(section.id) && studio.changed.length < studio.view.sections.length}
              busy={busy}
              onOps={onOps}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function StudioSection({
  section,
  stamp,
  highlight,
  busy,
  onOps,
}: {
  section: DeckSection;
  stamp: number;
  highlight: boolean;
  busy: boolean;
  onOps: (ops: DeckOp[]) => void;
}) {
  const reduce = useReducedMotion();
  const Renderer = SECTION_RENDERERS[section.id] as (props: SectionProps<DeckSectionId>) => React.ReactNode;
  return (
    <motion.section
      layout={reduce ? false : "position"}
      aria-label={SECTION_LABELS[section.id]}
      data-section={section.id}
      className="relative"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={section.id === "visual3d" ? "scene" : stamp}
          initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduce ? undefined : { opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
        >
          <Renderer section={section as never} busy={busy} onOps={onOps} />
        </motion.div>
      </AnimatePresence>
      {highlight && !reduce ? (
        <motion.span
          key={`glow-${stamp}`}
          aria-hidden
          className="pointer-events-none absolute -inset-2 rounded-[2.2rem] border"
          style={{ borderColor: "var(--d-1)", boxShadow: "0 0 40px -10px var(--d-1)" }}
          initial={{ opacity: 0.9 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
        />
      ) : null}
    </motion.section>
  );
}
