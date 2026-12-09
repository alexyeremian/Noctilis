import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Show } from "@/lib/types";

interface ShowCardProps {
  show: Show;
  priority?: boolean;
}

export function ShowCard({ show, priority = false }: ShowCardProps) {
  return (
    <article className="group">
      <Link
        href={`/spectacles/${show.slug}`}
        className="glass-panel glass-panel-hover flex flex-col overflow-hidden rounded-2xl"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0a0c14]">
          <Image
            src={show.coverImage}
            alt={show.title}
            fill
            priority={priority}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080f]/80 via-transparent to-transparent" />
          <span className="absolute top-3 left-3 rounded-full border border-white/15 bg-[#05060a]/75 px-3 py-1 text-[0.7rem] font-medium text-violet-100 backdrop-blur-md">
            {show.categoryLabel}
          </span>
          <span className="absolute right-3 bottom-3 rounded-full bg-[#05060a]/80 px-3 py-1 font-mono text-sm font-semibold text-white backdrop-blur-md">
            {show.priceLabel}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-semibold text-white">
              {show.title}
            </h3>
            <p className="mt-0.5 truncate text-sm text-slate-400">
              {show.durationLabel}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}
