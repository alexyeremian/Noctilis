"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from "motion/react";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Apparition douce. Sans animation quand l'utilisateur l'a demandé. */
export function Reveal({
  children,
  delay = 0,
  className,
  ...rest
}: { children: React.ReactNode; delay?: number } & HTMLMotionProps<"div">) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.55, ease: EASE_OUT, delay }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      animate="shown"
      variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.07 } } }}
    >
      {children}
    </motion.div>
  );
}

export const staggerItem = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE_OUT } },
};

export function useFinePointer(): boolean {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setFine(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return fine;
}

/** Carte qui s'incline vers le pointeur, avec un reflet. Immobile au toucher et en mouvement réduit. */
export function TiltCard({
  children,
  className = "",
  depth = 7,
  as = "article",
}: {
  children: React.ReactNode;
  className?: string;
  depth?: number;
  as?: "article" | "div";
}) {
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [depth, -depth]), { stiffness: 180, damping: 18 });
  const rotateY = useSpring(useTransform(px, [0, 1], [-depth, depth]), { stiffness: 180, damping: 18 });
  const glareX = useTransform(px, (value) => `${value * 100}%`);
  const glareY = useTransform(py, (value) => `${value * 100}%`);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${glareX} ${glareY}, rgba(167,139,250,0.16), transparent 55%)`;
  const active = fine && !reduce;
  const Tag = as === "div" ? motion.div : motion.article;

  return (
    <Tag
      ref={ref}
      variants={staggerItem}
      onPointerMove={(event) => {
        if (!active || !ref.current) return;
        const box = ref.current.getBoundingClientRect();
        px.set((event.clientX - box.left) / box.width);
        py.set((event.clientY - box.top) / box.height);
      }}
      onPointerLeave={() => {
        px.set(0.5);
        py.set(0.5);
      }}
      style={active ? { rotateX, rotateY, transformPerspective: 900 } : undefined}
      className={`mia-card group relative ${className}`}
    >
      {active ? (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glare }}
        />
      ) : null}
      {children}
    </Tag>
  );
}

export type OrbState = "idle" | "thinking" | "speaking";

/** La signature de Mia : une sphère de lumière qui respire, tourne en réfléchissant, pulse en parlant. */
export function MiaOrb({ state = "idle", size = 28 }: { state?: OrbState; size?: number }) {
  return (
    <span
      aria-hidden
      className={`mia-orb mia-orb--${state}`}
      style={{ width: size, height: size }}
    >
      <span className="mia-orb__core" />
    </span>
  );
}

export function ThinkingIndicator({ label = "Mia réfléchit" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-slate-400">
      <MiaOrb state="thinking" size={22} />
      <span>{label}</span>
      <span aria-hidden className="mia-wave">
        <i />
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}
