"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import type { DeckEffect, DeckSection } from "@/lib/mia/deck";

const ConceptScene = dynamic(() => import("@/components/mia/studio/ConceptScene"), {
  ssr: false,
  loading: () => <div className="mia-skeleton absolute inset-0" />,
});

const EFFECT_LABEL: Record<DeckEffect, string> = {
  drones: "Essaim de drones",
  lasers: "Faisceaux laser",
  mapping: "Façade en mapping",
  immersif: "Particules immersives",
  scene: "Scène augmentée",
};

type Capability = "pending" | "webgl" | "poster";

function detectCapability(): Capability {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return "poster";
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    return gl ? "webgl" : "poster";
  } catch {
    return "poster";
  }
}

export function Visual3D({ section }: { section: Extract<DeckSection, { id: "visual3d" }> }) {
  const reduce = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const [capability, setCapability] = useState<Capability>("pending");
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const [lite, setLite] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setCapability(detectCapability());
    setLite(window.matchMedia("(max-width: 768px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4);
  }, []);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { rootMargin: "200px" }
    );
    observer.observe(node);
    const onVisibility = () => setVisible(document.visibilityState === "visible" && node.getBoundingClientRect().top < window.innerHeight);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const animate = !reduce && !paused;

  return (
    <figure className="relative">
      <div
        ref={box}
        className="relative aspect-[16/9] w-full overflow-hidden rounded-[2rem] border border-white/10 sm:aspect-[21/9]"
        style={{ background: "var(--d-night)" }}
      >
        {capability === "webgl" && seen ? (
          <div className="absolute inset-0" data-testid="mia-3d-canvas">
            <ConceptScene
              effects={section.effects}
              colors={section.colors}
              style={section.style}
              animate={animate}
              visible={visible}
              lite={lite}
            />
          </div>
        ) : capability === "poster" ? (
          <Poster section={section} />
        ) : (
          <div className="mia-skeleton absolute inset-0" />
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
          <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[0.7rem] uppercase tracking-[0.16em] text-slate-200 backdrop-blur">
            Visualisation conceptuelle
          </span>
          {capability === "webgl" && !reduce ? (
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              className="pointer-events-auto rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs text-slate-200 backdrop-blur transition hover:text-white"
              aria-pressed={paused}
            >
              {paused ? "Lire" : "Pause"}
            </button>
          ) : null}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap gap-2 p-4">
          {section.effects.map((effect) => (
            <span key={effect} className="rounded-full bg-black/45 px-3 py-1 text-xs text-white backdrop-blur" style={{ boxShadow: "inset 0 0 0 1px var(--d-1)" }}>
              {EFFECT_LABEL[effect]}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 text-xs text-slate-500">{section.caption}</figcaption>
    </figure>
  );
}

function Poster({ section }: { section: Extract<DeckSection, { id: "visual3d" }> }) {
  return (
    <div className="absolute inset-0" data-testid="mia-3d-poster">
      {section.poster ? (
        <Image src={section.poster} alt="" fill sizes="90vw" className="object-cover opacity-70" />
      ) : null}
      <div
        aria-hidden
        className="absolute inset-0 mix-blend-color"
        style={{ background: "linear-gradient(135deg, var(--d-1), var(--d-2))", opacity: 0.4 }}
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
    </div>
  );
}
