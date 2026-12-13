"use client";

import React, { useEffect, useRef, useState } from "react";
import { MiaBlocks } from "@/components/mia/MiaBlocks";
import type { MiaMessage, ProjectSummary, QuoteModel } from "@/lib/mia/types";

const WELCOME: MiaMessage = {
  id: "welcome",
  role: "mia",
  text: "Bonjour, je suis Mia. Décrivez l'événement comme à une agence : la ville, le budget, ou simplement l'effet que vous cherchez.",
  blocks: [
    {
      type: "suggestions",
      items: [
        { label: "Inauguration spectaculaire", message: "Je veux quelque chose d'impressionnant pour une inauguration." },
        { label: "Drones à Lyon", message: "Je dispose de 100 000 € et je veux un spectacle de drones à Lyon." },
        { label: "Lieux près de Versailles", message: "Trouve-moi un endroit adapté pour un spectacle de drones près de Versailles." },
      ],
    },
  ],
};

export function MiaStudio({ initialProjects }: { initialProjects: ProjectSummary[] }) {
  const [projects, setProjects] = useState(initialProjects);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MiaMessage[]>([WELCOME]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function openProject(id: string) {
    setListOpen(false);
    setError(null);
    const response = await fetch(`/api/mia/projects/${id}`);
    const data = (await response.json()) as { messages?: MiaMessage[]; error?: string };
    if (!response.ok || !data.messages) {
      setError(data.error ?? "Projet introuvable.");
      return;
    }
    setProjectId(id);
    setMessages(data.messages.length > 0 ? data.messages : [WELCOME]);
  }

  function startNew() {
    setProjectId(null);
    setMessages([WELCOME]);
    setListOpen(false);
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setDraft("");
    setError(null);
    setPending(true);
    setMessages((current) => [...current, { id: `local-${Date.now()}`, role: "user", text: message, blocks: [] }]);
    try {
      const response = await fetch("/api/mia/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, projectId: projectId ?? undefined }),
      });
      const data = (await response.json()) as {
        projectId?: string;
        message?: MiaMessage;
        projects?: ProjectSummary[];
        error?: string;
      };
      if (response.status === 401) {
        window.location.assign("/connexion?ensuite=%2Fmia");
        return;
      }
      if (!response.ok || !data.message || !data.projectId) {
        setError(data.error ?? "Mia n'a pas pu répondre.");
        setPending(false);
        return;
      }
      setProjectId(data.projectId);
      if (data.projects) setProjects(data.projects);
      setMessages((current) => [...current, data.message as MiaMessage]);
    } catch {
      setError("Mia n'a pas pu répondre.");
    } finally {
      setPending(false);
    }
  }

  function onQuoteStatus(quote: QuoteModel) {
    setMessages((current) =>
      current.map((message) => ({
        ...message,
        blocks: message.blocks.map((block) =>
          block.type === "quote" && block.quote.id === quote.id ? { type: "quote", quote } : block
        ),
      }))
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <aside className={`${listOpen ? "absolute inset-x-0 top-0 z-20 h-full" : "hidden"} w-full border-white/10 bg-[#070910] p-4 lg:static lg:block lg:w-64 lg:border-r`}>
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">Projets</p>
          <button type="button" onClick={() => setListOpen(false)} className="text-sm text-slate-300 lg:hidden">
            Fermer
          </button>
        </div>
        <button type="button" onClick={startNew} className="btn-secondary mt-3 w-full rounded-full px-3 py-2 text-sm">
          Nouveau projet
        </button>
        <ul className="mt-4 space-y-1">
          {projects.map((project) => (
            <li key={project.id}>
              <button
                type="button"
                onClick={() => openProject(project.id)}
                className={`w-full rounded-2xl px-3 py-2 text-left text-sm ${
                  project.id === projectId ? "bg-white/[0.06] text-white" : "text-slate-300 hover:text-white"
                }`}
              >
                {project.title}
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <div ref={scroller} data-testid="mia-thread" className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-8">
          {messages.map((message) => (
            <article key={message.id} className={message.role === "user" ? "ml-auto max-w-xl" : "max-w-3xl"}>
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                {message.role === "mia" ? "Mia" : "Vous"}
              </p>
              <div
                className={
                  message.role === "user"
                    ? "mt-2 rounded-3xl bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-white"
                    : "mt-2 text-sm leading-relaxed text-slate-100"
                }
              >
                {message.text}
              </div>
              {message.role === "mia" ? (
                <MiaBlocks blocks={message.blocks} onSend={send} onQuoteStatus={onQuoteStatus} />
              ) : null}
            </article>
          ))}
          {pending ? <p className="text-sm text-slate-400">Mia consulte le catalogue…</p> : null}
          {error ? <p className="text-sm text-sky-200">{error}</p> : null}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
          className="border-t border-white/10 p-4 sm:px-8"
        >
          <div className="flex items-end gap-2">
            <button type="button" onClick={() => setListOpen(true)} className="shrink-0 whitespace-nowrap rounded-full px-3 py-3 text-sm text-slate-300 lg:hidden">
              Projets
            </button>
            <label className="min-w-0 flex-1">
              <span className="sr-only">Message pour Mia</span>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(draft);
                  }
                }}
                rows={2}
                placeholder="Décrivez l'événement"
                className="input-dark w-full resize-none rounded-3xl px-4 py-3 text-base"
              />
            </label>
            <button type="submit" data-testid="mia-send" disabled={pending || draft.trim().length === 0} className="btn-primary shrink-0 whitespace-nowrap rounded-full px-5 py-3 text-sm disabled:opacity-50">
              Envoyer
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
