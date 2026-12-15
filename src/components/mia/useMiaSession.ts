"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MiaBlock, MiaMessage, ProjectSummary, QuoteModel } from "@/lib/mia/types";

export const WELCOME: MiaMessage = {
  id: "welcome",
  role: "mia",
  text: "Bonjour, je suis Mia. Dites-moi le projet comme il vous vient : l'occasion, le lieu, ce que vous voulez que les gens retiennent. Je garde le fil, et je ne vous montre un spectacle que lorsque le catalogue a de quoi le porter.",
  blocks: [],
};

type StreamHandlers = {
  onMeta: (meta: { projectId: string; projects?: ProjectSummary[] }) => void;
  onDelta: (text: string) => void;
  onBlock: (block: MiaBlock) => void;
  onEvent?: (event: string, data: Record<string, unknown>) => void;
  onDone: (done: { message: MiaMessage; projects?: ProjectSummary[] }) => void;
  onError: (error: string) => void;
};

export type MiaSession = ReturnType<typeof useMiaSession>;

export function useMiaSession(
  initialProjects: ProjectSummary[],
  options: {
    onEvent?: (event: string, data: Record<string, unknown>) => void;
    onOpen?: (opened: { project: Record<string, unknown>; deckView?: unknown } | null) => void;
  } = {}
) {
  const [projects, setProjects] = useState(initialProjects);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [messages, setMessages] = useState<MiaMessage[]>([WELCOME]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    void fetch("/api/mia/projects")
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { projects?: ProjectSummary[] };
        if (data.projects) setProjects(data.projects);
      })
      .catch(() => undefined);
  }, []);

  const openProject = useCallback(async (id: string) => {
    setError(null);
    const response = await fetch(`/api/mia/projects/${id}`);
    const data = (await response.json()) as {
      project?: Record<string, unknown> & { title: string };
      messages?: MiaMessage[];
      deckView?: unknown;
      error?: string;
    };
    if (!response.ok || !data.messages) {
      setError(data.error ?? "Projet introuvable.");
      return;
    }
    setProjectId(id);
    setTitle(data.project?.title ?? "");
    setMessages(data.messages.length > 0 ? data.messages : [WELCOME]);
    if (data.project) optionsRef.current.onOpen?.({ project: data.project, deckView: data.deckView });
  }, []);

  const startNew = useCallback(() => {
    setProjectId(null);
    setTitle("");
    setMessages([WELCOME]);
    setError(null);
    optionsRef.current.onOpen?.(null);
  }, []);

  const rename = useCallback(
    async (next: string) => {
      const value = next.trim();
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
    },
    [projectId, title]
  );

  const removeProject = useCallback(async () => {
    if (!projectId) return;
    const response = await fetch(`/api/mia/projects/${projectId}`, { method: "DELETE" });
    if (!response.ok) {
      setError("La conversation n'a pas été supprimée.");
      return;
    }
    setProjects((current) => current.filter((item) => item.id !== projectId));
    startNew();
  }, [projectId, startNew]);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || pending) return;
      setError(null);
      setPending(true);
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
        await readStream(response.body, {
          onMeta: (meta) => {
            setProjectId(meta.projectId);
            if (meta.projects) setProjects(meta.projects);
            setTitle((current) => current || message.slice(0, 80));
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
          onEvent: (event, data) => optionsRef.current.onEvent?.(event, data),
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
    },
    [pending, projectId]
  );

  const onQuoteStatus = useCallback((quote: QuoteModel) => {
    setMessages((current) =>
      current.map((message) => ({
        ...message,
        blocks: message.blocks.map((block) =>
          block.type === "quote" && block.quote.id === quote.id ? { type: "quote", quote } : block
        ),
      }))
    );
  }, []);

  const last = messages.at(-1);
  const thinking = pending && last?.role === "mia" && last.text === "" && last.blocks.length === 0;
  const speaking = pending && !thinking;

  return {
    projects,
    projectId,
    setProjectId,
    setProjects,
    title,
    setTitle,
    messages,
    pending,
    thinking,
    speaking,
    error,
    setError,
    openProject,
    startNew,
    rename,
    removeProject,
    send,
    onQuoteStatus,
  };
}

async function readStream(body: ReadableStream<Uint8Array>, handlers: StreamHandlers) {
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
      } else {
        handlers.onEvent?.(event, data);
      }
    }
  }
}
