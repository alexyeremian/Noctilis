"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { MiaConversation } from "@/components/mia/MiaConversation";
import type { StudioState } from "@/components/mia/studio/MiaStudioCanvas";
import { EASE_OUT, MiaOrb } from "@/components/mia/ui/motion";
import { useMiaSession, type MiaSession } from "@/components/mia/useMiaSession";
import type { DeckOp, DeckSectionId, DeckView } from "@/lib/mia/deck";
import type { ProjectSummary } from "@/lib/mia/types";

const MiaStudioCanvas = dynamic(() => import("@/components/mia/studio/MiaStudioCanvas"), {
  ssr: false,
  loading: () => (
    <div className="space-y-6 p-6">
      <div className="mia-skeleton h-64 rounded-[2rem]" />
      <div className="mia-skeleton h-40 rounded-3xl" />
    </div>
  ),
});

type Mode = "conversation" | "studio";

export function MiaWorkspace({ initialProjects }: { initialProjects: ProjectSummary[] }) {
  const [mode, setMode] = useState<Mode>("conversation");
  const [studio, setStudio] = useState<StudioState | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [studioBusy, setStudioBusy] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const stampRef = useRef(0);

  useEffect(() => {
    if (notes.length === 0) return;
    const timer = window.setTimeout(() => setNotes([]), 5000);
    return () => window.clearTimeout(timer);
  }, [notes]);

  const showDeck = useCallback((view: DeckView, changed: DeckSectionId[]) => {
    stampRef.current += 1;
    const stamp = stampRef.current;
    setStudio((current) => {
      const stamps = { ...(current?.stamps ?? {}) };
      for (const id of changed) stamps[id] = stamp;
      return { view, changed, stamps };
    });
    setNotes(view.notes);
  }, []);

  const session = useMiaSession(initialProjects, {
    onEvent: (event, data) => {
      if (event === "deck" && data.view) showDeck(data.view as DeckView, (data.changed as DeckSectionId[]) ?? []);
    },
    onOpen: (opened) => {
      setNotes([]);
      setStudio(null);
      if (opened?.deckView) showDeck(opened.deckView as DeckView, []);
    },
  });

  async function editDeck(payload: { ops?: DeckOp[]; command?: string }) {
    if (studioBusy) return;
    setStudioBusy(true);
    try {
      const response = await fetch("/api/mia/deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: session.projectId ?? undefined, ...payload }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        projectId?: string;
        projects?: ProjectSummary[];
        view?: DeckView;
        changed?: DeckSectionId[];
        unparsed?: boolean;
        error?: string;
      };
      if (response.status === 422 && data.unparsed && payload.command) {
        setNotes(["Mia s'en occupe dans la conversation."]);
        void session.send(payload.command);
        return;
      }
      if (!response.ok || !data.view || !data.projectId) {
        setNotes([data.error ?? "La présentation n'a pas été modifiée."]);
        return;
      }
      if (!session.projectId) {
        session.setProjectId(data.projectId);
        session.setTitle("Présentation Mia Studio");
      }
      if (data.projects) session.setProjects(data.projects);
      showDeck(data.view, data.changed ?? []);
    } catch {
      setNotes(["La présentation n'a pas été modifiée."]);
    } finally {
      setStudioBusy(false);
    }
  }

  const canvas = (
    <MiaStudioCanvas
      studio={studio}
      busy={studioBusy || session.pending}
      notes={notes}
      onOps={(ops) => void editDeck({ ops })}
      onCommand={(command) => void editDeck({ command })}
    />
  );

  return (
    <div className="mia-stage flex h-full min-h-0">
      <ProjectRail session={session} open={listOpen} onClose={() => setListOpen(false)} />
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setListOpen(true)} className="mia-chip shrink-0 px-3 py-1.5 text-sm lg:hidden">
              Projets
            </button>
            <MiaOrb size={18} state={session.thinking ? "thinking" : session.speaking ? "speaking" : "idle"} />
            {editingTitle ? (
              <input
                autoFocus
                defaultValue={session.title}
                aria-label="Titre de la conversation"
                onBlur={(event) => {
                  setEditingTitle(false);
                  void session.rename(event.target.value);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setEditingTitle(false);
                    void session.rename((event.target as HTMLInputElement).value);
                  }
                }}
                className="input-dark min-w-0 flex-1 rounded-full px-3 py-1.5 text-sm"
              />
            ) : (
              <button
                type="button"
                onClick={() => session.projectId && setEditingTitle(true)}
                title={session.projectId ? "Renommer" : undefined}
                className="mia-focus hidden truncate rounded-lg text-left text-sm text-slate-200 sm:block"
              >
                {session.projectId ? session.title || "Conversation" : "Nouvelle conversation"}
              </button>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ModeSwitch mode={mode} onChange={setMode} hasDeck={Boolean(studio)} />
            {session.projectId ? (
              <button
                type="button"
                onClick={() => void session.removeProject()}
                className="hidden rounded-full px-3 py-1.5 text-sm text-slate-500 transition hover:text-white sm:block"
              >
                Supprimer
              </button>
            ) : null}
          </div>
        </header>
        <div className="relative min-h-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            {mode === "conversation" ? (
              <motion.div
                key="conversation"
                className="h-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <MiaConversation session={session} />
              </motion.div>
            ) : (
              <motion.div
                key="studio"
                className="flex h-full min-h-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <div className="hidden w-[24rem] shrink-0 border-r border-white/[0.06] xl:block">
                  <MiaConversation session={session} compact />
                </div>
                <div className="min-w-0 flex-1">{canvas}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

function ModeSwitch({ mode, onChange, hasDeck }: { mode: Mode; onChange: (mode: Mode) => void; hasDeck: boolean }) {
  const items: { id: Mode; label: string }[] = [
    { id: "conversation", label: "Conversation" },
    { id: "studio", label: "Studio" },
  ];
  return (
    <div role="tablist" aria-label="Mode de Mia" className="relative flex rounded-full border border-white/10 bg-white/[0.03] p-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={mode === item.id}
          data-testid={`mia-mode-${item.id}`}
          onClick={() => onChange(item.id)}
          className={`relative rounded-full px-3 py-1 text-sm transition ${mode === item.id ? "text-white" : "text-slate-400 hover:text-white"}`}
        >
          {mode === item.id ? (
            <motion.span
              layoutId="mia-mode-pill"
              className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-500/35 to-sky-500/25"
              transition={{ duration: 0.35, ease: EASE_OUT }}
            />
          ) : null}
          <span className="relative">
            {item.label}
            {item.id === "studio" && hasDeck && mode !== "studio" ? (
              <span aria-hidden className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-sky-300 align-middle" />
            ) : null}
          </span>
        </button>
      ))}
    </div>
  );
}

function ProjectRail({ session, open, onClose }: { session: MiaSession; open: boolean; onClose: () => void }) {
  const list = (
    <>
      <div className="flex items-center justify-between">
        <p className="mia-eyebrow">Projets</p>
        <button type="button" onClick={onClose} className="text-sm text-slate-300 lg:hidden">
          Fermer
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          session.startNew();
          onClose();
        }}
        className="btn-secondary mt-3 w-full rounded-full px-3 py-2 text-sm"
      >
        Nouvelle conversation
      </button>
      <ul className="mia-scroll mt-4 space-y-1 overflow-y-auto">
        {session.projects.map((project) => (
          <li key={project.id}>
            <button
              type="button"
              onClick={() => {
                void session.openProject(project.id);
                onClose();
              }}
              className={`relative w-full rounded-2xl px-3 py-2 text-left text-sm transition ${
                project.id === session.projectId ? "text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              {project.id === session.projectId ? (
                <motion.span
                  layoutId="mia-rail-active"
                  className="absolute inset-0 rounded-2xl border border-white/10 bg-white/[0.05]"
                  transition={{ duration: 0.35, ease: EASE_OUT }}
                />
              ) : null}
              <span className="relative line-clamp-2">{project.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {session.projectId ? (
        <button
          type="button"
          onClick={() => {
            void session.removeProject();
            onClose();
          }}
          className="mt-auto pt-4 text-left text-sm text-slate-500 hover:text-white sm:hidden"
        >
          Supprimer ce projet
        </button>
      ) : null}
    </>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.06] bg-[#06070d]/70 p-4 backdrop-blur-xl lg:flex">
        {list}
      </aside>
      <AnimatePresence>
        {open ? (
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="absolute inset-y-0 left-0 z-30 flex w-[min(20rem,88vw)] flex-col border-r border-white/10 bg-[#070910]/95 p-4 backdrop-blur-xl lg:hidden"
          >
            {list}
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
