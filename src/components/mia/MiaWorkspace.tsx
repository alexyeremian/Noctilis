"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MiaConversation } from "@/components/mia/MiaConversation";
import { EASE_OUT, MiaOrb } from "@/components/mia/ui/motion";
import { useMiaSession } from "@/components/mia/useMiaSession";
import type { ProjectSummary } from "@/lib/mia/types";

export function MiaWorkspace({ initialProjects }: { initialProjects: ProjectSummary[] }) {
  const session = useMiaSession(initialProjects);
  const [listOpen, setListOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);

  return (
    <div className="mia-stage flex h-full min-h-0">
      <ProjectRail
        session={session}
        open={listOpen}
        onClose={() => setListOpen(false)}
      />
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setListOpen(true)}
              className="mia-chip shrink-0 px-3 py-1.5 text-sm lg:hidden"
            >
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
                className="mia-focus truncate rounded-lg text-left text-sm text-slate-200"
              >
                {session.projectId ? session.title || "Conversation" : "Nouvelle conversation"}
              </button>
            )}
          </div>
          {session.projectId ? (
            <button
              type="button"
              onClick={() => void session.removeProject()}
              className="shrink-0 rounded-full px-3 py-1.5 text-sm text-slate-500 transition hover:text-white"
            >
              Supprimer
            </button>
          ) : null}
        </header>
        <div className="min-h-0 flex-1">
          <MiaConversation session={session} />
        </div>
      </section>
    </div>
  );
}

function ProjectRail({
  session,
  open,
  onClose,
}: {
  session: ReturnType<typeof useMiaSession>;
  open: boolean;
  onClose: () => void;
}) {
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
