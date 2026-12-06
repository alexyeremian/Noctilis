import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Clock, Users } from "lucide-react";
import type { Show } from "@/lib/types";

interface ShowCardProps {
  show: Show;
  priority?: boolean;
}

export function ShowCard({ show, priority = false }: ShowCardProps) {
  return (
    <article className="glass-panel glass-panel-hover group flex flex-col overflow-hidden rounded-2xl">
      <Link
        href={`/spectacles/${show.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[#0a0c14]"
      >
        <Image
          src={show.coverImage}
          alt={show.title}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080f] via-[#07080f]/20 to-transparent" />

        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full border border-white/15 bg-[#05060a]/75 px-3 py-1 text-[0.7rem] font-medium tracking-wide text-violet-200 backdrop-blur-md">
            {show.categoryLabel}
          </span>
          <span className="inline-flex items-center rounded-full border border-white/12 bg-[#05060a]/70 px-2.5 py-1 text-[0.68rem] text-slate-300 backdrop-blur-md">
            {show.indoorOutdoor}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3">
          <Link href={`/spectacles/${show.slug}`} className="group/title">
            <h3 className="font-display text-xl font-semibold tracking-tight text-white transition group-hover/title:text-violet-300">
              {show.title}
            </h3>
          </Link>
          <p className="mt-1 text-xs font-medium text-sky-300/90">
            {show.subtitle}
          </p>
        </div>

        <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-slate-400">
          {show.shortDescription}
        </p>

        <div className="mb-5 grid grid-cols-2 gap-2.5 border-y border-white/[0.07] py-3 text-xs text-slate-300">
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0 text-violet-400" />
            <span className="truncate">{show.durationLabel}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Users className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span className="truncate">{show.audienceLabel}</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3">
          <div>
            <p className="text-[0.68rem] uppercase tracking-[0.16em] text-slate-500">
              Tarif indicatif
            </p>
            <p className="font-mono text-sm font-semibold text-white">
              {show.priceLabel}
            </p>
          </div>

          <Link
            href={`/spectacles/${show.slug}`}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white group-hover:border-violet-400/50 group-hover:bg-violet-500/15"
          >
            <span>Découvrir</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
