"use client";

import React, { useEffect, useRef, useState } from "react";
import { MiaBlocks } from "@/components/mia/MiaBlocks";
import type { MiaBlock, MiaMessage, ProjectSummary, QuoteModel } from "@/lib/mia/types";

const WELCOME: MiaMessage = {
  id: "welcome",
  role: "mia",
  text: "Bonjour, je suis Mia. Dites-moi le projet comme il vous vient : l'occasion, le lieu, ce que vous voulez que les gens retiennent. Je garde le fil, et je ne vous montre un spectacle que lorsque le catalogue a de quoi le porter.",
  blocks: [],
};

export function MiaStudio({ initialProjects }: { initialProjects: ProjectSummary[] }) {
  const [projects, setProjects] = useState(initialProjects);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [messages, setMessages] = useState<MiaMessage[]>([WELCOME]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  useEffect(() => {
    void fetch("/api/mia/projects")
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { projects?: ProjectSummary[] };
        if (data.projects) setProjects(data.projects);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (!node || !stick.current) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  function onScroll() {
    const node = scroller.current;
    if (!node) return;
    stick.current = node.scrollHeight - node.scrollTop - node.clientHeight < 96;
  }

  async function openProject(id: string) {
    setListOpen(false);
    setError(null);
    const response = await fetch(`/api/mia/projects/${id}`);
    const data = (await response.json()) as { project?: { title: string }; messages?: MiaMessage[]; error?: string };
    if (!response.ok || !data.messages) {
      setError(data.error ?? "Projet introuvable.");
      return;
    }
    setProjectId(id);
    setTitle(data.project?.title ?? "");
    setMessages(data.messages.length > 0 ? data.messages : [WELCOME]);
  }

  function startNew() {
    setProjectId(null);
    setTitle("");
    setEditingTitle(false);
    setMessages([WELCOME]);
    setListOpen(false);
    setError(null);
  }

  async function rename(next: string) {
    const value = next.trim();
    setEditingTitle(false);
    if (!projectId || !value || value === title) return;
    const response = await fetch(`/api/mia/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: value }),
    });
    if (!response.ok) {
      setError("Le titre n'a pas été modifié.");
      return;
    }
    setTitle(value);
    setProjects((current) => current.map((item) => (item.id === projectId ? { ...item, title: value } : item)));
  }

  async function removeProject() {
    if (!projectId) return;
    const response = await fetch(`/api/mia/projects/${projectId}`, { method: "DELETE" });
    if (!response.ok) {
      setError("La conversation n'a pas été supprimée.");
      return;
    }
    setProjects((current) => current.filter((item) => item.id !== projectId));
    startNew();
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setDraft("");
    setError(null);
    setPending(true);
    stick.current = true;
    const localId = `stream-${Date.now()}`;
    setMessages((current) => [
      ...current,
      { id: `local-${Date.now()}`, role: "user", text: message, blocks: [] },
      { id: localId, role: "mia", text: "", blocks: [] },
    ]);
    try {
      const response = await fetch("/api/mia/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, projectId: projectId ?? undefined }),
      });
      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || !contentType.includes("text/event-stream") || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setMessages((current) => current.filter((item) => item.id !== localId));
        setError(data.error ?? "Mia n'a pas pu répondre.");
        return;
      }
      await readStream(response.body, localId, {
        onMeta: (meta) => {
          setProjectId(meta.projectId);
          if (meta.projects) setProjects(meta.projects);
          if (!title) setTitle(message.slice(0, 80));
        },
        onDelta: (piece) => {
          setMessages((current) =>
            current.map((item) => (item.id === localId ? { ...item, text: item.text + piece } : item))
          );
        },
        onBlock: (block) => {
          setMessages((current) =>
            current.map((item) => (item.id === localId ? { ...item, blocks: [...item.blocks, block] } : item))
          );
        },
        onDone: (done) => {
          setMessages((current) => current.map((item) => (item.id === localId ? done.message : item)));
          if (done.projects) setProjects(done.projects);
        },
        onError: (note) => {
          setError(note);
          setMessages((current) =>
            current.filter((item) => item.id !== localId || item.text.length > 0 || item.blocks.length > 0)
          );
        },
      });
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

  const thinking = pending && messages.at(-1)?.role === "mia" && messages.at(-1)?.text === "" && messages.at(-1)?.blocks.length === 0;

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
          Nouvelle conversation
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
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-8">
          {editingTitle ? (
            <input
              autoFocus
              defaultValue={title}
              aria-label="Titre de la conversation"
              onBlur={(event) => void rename(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void rename((event.target as HTMLInputElement).value);
              }}
              className="input-dark min-w-0 flex-1 rounded-full px-3 py-1.5 text-sm"
            />
          ) : (
            <button type="button" onClick={() => projectId && setEditingTitle(true)} className="truncate text-left text-sm text-slate-200">
              {projectId ? title || "Conversation" : "Nouvelle conversation"}
            </button>
          )}
          <div className="flex shrink-0 gap-2">
            {projectId ? (
              <button type="button" onClick={() => void removeProject()} className="rounded-full px-3 py-1.5 text-sm text-slate-400 hover:text-white">
                Supprimer
              </button>
            ) : null}
          </div>
        </div>
        <div
          ref={scroller}
          onScroll={onScroll}
          data-testid="mia-thread"
          className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-8"
        >
          {messages.map((message) => (
            <article key={message.id} className={message.role === "user" ? "ml-auto max-w-xl" : "max-w-3xl"}>
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                {message.role === "mia" ? "Mia" : "Vous"}
              </p>
              {message.text ? (
                <div
                  className={
                    message.role === "user"
                      ? "mt-2 whitespace-pre-wrap break-words rounded-3xl bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-white"
                      : "mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-100"
                  }
                >
                  {message.text}
                </div>
              ) : null}
              {message.role === "mia" && message.blocks.length > 0 ? (
                <MiaBlocks blocks={message.blocks} onSend={send} onQuoteStatus={onQuoteStatus} />
              ) : null}
            </article>
          ))}
          {thinking ? <p className="text-sm text-slate-400">Mia réfléchit…</p> : null}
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
                placeholder="Écrivez à Mia"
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

type StreamHandlers = {
  onMeta: (meta: { projectId: string; projects?: ProjectSummary[] }) => void;
  onDelta: (text: string) => void;
  onBlock: (block: MiaBlock) => void;
  onDone: (done: { message: MiaMessage; projects?: ProjectSummary[] }) => void;
  onError: (error: string) => void;
};

async function readStream(body: ReadableStream<Uint8Array>, localId: string, handlers: StreamHandlers) {
  void localId;
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      const event = frame.match(/^event:\s*(\S+)/m)?.[1] ?? "message";
      const dataLine = frame
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("");
      if (!dataLine) continue;
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(dataLine) as Record<string, unknown>;
      } catch {
        continue;
      }
      if (event === "meta" && typeof data.projectId === "string") {
        handlers.onMeta({ projectId: data.projectId, projects: data.projects as ProjectSummary[] | undefined });
      } else if (event === "delta" && typeof data.text === "string") {
        handlers.onDelta(data.text);
      } else if (event === "block" && data.block) {
        handlers.onBlock(data.block as MiaBlock);
      } else if (event === "done" && data.message) {
        handlers.onDone({ message: data.message as MiaMessage, projects: data.projects as ProjectSummary[] | undefined });
      } else if (event === "error" && typeof data.error === "string") {
        handlers.onError(data.error);
      }
    }
  }
}
