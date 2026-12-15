"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MiaBlocks } from "@/components/mia/MiaBlocks";
import { EASE_OUT, MiaOrb, ThinkingIndicator } from "@/components/mia/ui/motion";
import type { MiaSession } from "@/components/mia/useMiaSession";

const OPENERS = [
  { label: "Anniversaire d'entreprise", message: "Je cherche un spectacle pour les 50 ans de mon entreprise." },
  { label: "Drones pour 500 personnes", message: "Je veux organiser un spectacle de drones pour 500 personnes." },
  { label: "Mariage près d'un château", message: "C'est pour un mariage, idéalement près d'un château." },
  { label: "Drones ou mapping ?", message: "Quelle est la différence entre un spectacle de drones et un mapping vidéo ?" },
];

export function MiaConversation({ session, compact = false }: { session: MiaSession; compact?: boolean }) {
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const fresh = session.messages.length === 1 && session.messages[0]?.id === "welcome";

  useEffect(() => {
    const node = scroller.current;
    if (!node || !stick.current) return;
    node.scrollTo({ top: node.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [session.messages, session.pending, reduce]);

  function onScroll() {
    const node = scroller.current;
    if (!node) return;
    stick.current = node.scrollHeight - node.scrollTop - node.clientHeight < 96;
  }

  function submit(text: string) {
    if (!text.trim() || session.pending) return;
    stick.current = true;
    setDraft("");
    void session.send(text);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scroller}
        onScroll={onScroll}
        data-testid="mia-thread"
        className={`mia-scroll min-h-0 flex-1 overflow-y-auto ${compact ? "px-4 py-5" : "px-4 py-8 sm:px-10"}`}
      >
        <div className={`mx-auto flex flex-col gap-7 ${compact ? "max-w-none" : "max-w-3xl"}`}>
          {fresh && !compact ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EASE_OUT }}
              className="flex flex-col items-start gap-5 pt-6 sm:pt-12"
            >
              <MiaOrb size={56} />
              <h1 className="font-display text-3xl leading-tight text-white sm:text-5xl">
                <span className="text-gradient-luminous">Imaginons votre soirée.</span>
              </h1>
            </motion.div>
          ) : null}
          <AnimatePresence initial={false}>
            {session.messages.map((message) => (
              <motion.article
                key={message.id}
                layout={reduce ? false : "position"}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
                className={message.role === "user" ? "ml-auto max-w-[85%] sm:max-w-xl" : "w-full"}
              >
                {message.role === "user" ? (
                  <div className="whitespace-pre-wrap break-words rounded-[1.4rem] rounded-br-md border border-white/8 bg-gradient-to-br from-violet-500/15 to-sky-500/10 px-4 py-3 text-[0.95rem] leading-relaxed text-white">
                    {message.text}
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <div className="pt-0.5">
                      <MiaOrb
                        size={22}
                        state={session.pending && message.id.startsWith("stream-") ? (message.text ? "speaking" : "thinking") : "idle"}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      {message.text ? (
                        <p
                          className={`whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-slate-100 ${
                            session.pending && message.id.startsWith("stream-") ? "mia-caret" : ""
                          }`}
                        >
                          {message.text}
                        </p>
                      ) : session.pending && message.id.startsWith("stream-") && message.blocks.length === 0 ? (
                        <ThinkingIndicator />
                      ) : null}
                      {message.blocks.length > 0 ? (
                        <MiaBlocks blocks={message.blocks} onSend={submit} onQuoteStatus={session.onQuoteStatus} />
                      ) : null}
                    </div>
                  </div>
                )}
              </motion.article>
            ))}
          </AnimatePresence>
          {fresh ? (
            <div className="flex flex-wrap gap-2 pl-9">
              {OPENERS.map((item, index) => (
                <motion.button
                  key={item.label}
                  type="button"
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + index * 0.07, duration: 0.4, ease: EASE_OUT }}
                  onClick={() => submit(item.message)}
                  className="mia-chip px-3.5 py-1.5 text-sm"
                >
                  {item.label}
                </motion.button>
              ))}
            </div>
          ) : null}
          <AnimatePresence>
            {session.error ? (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-sky-300/20 bg-sky-400/5 px-4 py-3 text-sm text-sky-100"
              >
                {session.error}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(draft);
        }}
        className={compact ? "p-3" : "px-4 pb-5 pt-2 sm:px-10"}
      >
        <div className={`mia-dock mx-auto ${compact ? "max-w-none" : "max-w-3xl"}`}>
          <div className="flex items-end gap-2 p-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Message pour Mia</span>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    submit(draft);
                  }
                }}
                rows={compact ? 1 : 2}
                placeholder="Décrivez votre événement à Mia"
                className="w-full resize-none bg-transparent px-3 py-2.5 text-base text-white placeholder:text-slate-500 focus:outline-none"
              />
            </label>
            <button
              type="submit"
              data-testid="mia-send"
              disabled={session.pending || draft.trim().length === 0}
              className="btn-primary shrink-0 whitespace-nowrap rounded-full px-5 py-2.5 text-sm disabled:opacity-40"
            >
              Envoyer
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
