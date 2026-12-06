"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import type { ShowGalleryItem } from "@/lib/types";

interface ShowGalleryProps {
  title: string;
  gallery: ShowGalleryItem[];
  videoPreviewCaption: string;
  videoPreviewDuration: string;
}

export function ShowGallery({
  title,
  gallery,
  videoPreviewCaption,
  videoPreviewDuration,
}: ShowGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const activeItem = gallery[activeIndex] ?? gallery[0];

  useEffect(() => {
    if (!isPlayingPreview || gallery.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % gallery.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isPlayingPreview, gallery.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev + 1) % gallery.length);
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, gallery.length]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % gallery.length);
  };

  return (
    <div className="space-y-4">
      {/* Visuel principal */}
      <div className="glass-panel relative overflow-hidden rounded-3xl">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#090b13]">
          <Image
            key={activeItem.src}
            src={activeItem.src}
            alt={activeItem.alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 66vw"
            className={`object-cover transition-all duration-700 ${
              isPlayingPreview ? "scale-105" : "scale-100"
            }`}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/85 via-transparent to-[#05060a]/25" />

          {/* Badge scène + bouton aperçu */}
          <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#05060a]/75 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              <span>{activeItem.sceneTag}</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlayingPreview((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-[#05060a]/80 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:border-sky-400 hover:bg-violet-500/25"
              >
                {isPlayingPreview ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-sky-300" />
                    <span>Pause aperçu</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-violet-300" />
                    <span>Aperçu scénique ({videoPreviewDuration})</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Ouvrir la visionneuse plein écran"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#05060a]/75 text-white backdrop-blur-md transition hover:border-violet-400/60 hover:bg-white/10"
              >
                <Expand className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Flèches */}
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Visuel précédent"
                className="absolute top-1/2 left-4 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#05060a]/70 text-white backdrop-blur-md transition hover:border-violet-400/60 hover:bg-violet-500/25"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Visuel suivant"
                className="absolute top-1/2 right-4 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#05060a]/70 text-white backdrop-blur-md transition hover:border-violet-400/60 hover:bg-violet-500/25"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Légende basse */}
          <div className="absolute inset-x-4 bottom-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-sky-300">
                {videoPreviewCaption}
              </p>
              <p className="mt-0.5 text-sm text-white/95">
                {activeItem.caption}
              </p>
            </div>
            <span className="font-mono text-xs text-slate-300">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(gallery.length).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>

      {/* Miniatures */}
      <div className="grid grid-cols-3 gap-3">
        {gallery.map((item, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={`${item.src}-${idx}`}
              type="button"
              onClick={() => {
                setIsPlayingPreview(false);
                setActiveIndex(idx);
              }}
              className={`group relative overflow-hidden rounded-2xl border text-left transition ${
                isCurrent
                  ? "border-violet-400 ring-2 ring-violet-500/30"
                  : "border-white/10 opacity-75 hover:border-white/30 hover:opacity-100"
              }`}
            >
              <div className="relative aspect-[16/9] w-full bg-[#090b13]">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 768px) 33vw, 220px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05060a]/80 via-transparent to-transparent" />
                <span className="absolute bottom-2 left-2.5 text-[0.7rem] font-medium text-white">
                  {item.sceneTag}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Lightbox plein écran */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visionneuse — ${title}`}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#030408]/95 p-4 backdrop-blur-xl sm:p-8"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Fermer la visionneuse"
            className="absolute top-5 right-5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:border-violet-400 hover:bg-violet-500/30"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="w-full max-w-5xl space-y-4">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/12 bg-black">
              <Image
                src={activeItem.src}
                alt={activeItem.alt}
                fill
                sizes="100vw"
                className="object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                  {title} · {activeItem.sceneTag}
                </p>
                <p className="mt-1 text-sm text-slate-200">
                  {activeItem.caption}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-full"
                  aria-label="Image précédente"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-full"
                  aria-label="Image suivante"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
