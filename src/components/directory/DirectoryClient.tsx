"use client";

import React, { useMemo, useState } from "react";
import type { DirectoryEntry } from "@/lib/directory/tech-shows";

const TRADES = [
  "Tous",
  "Spectacle de drones",
  "Drones en intérieur",
  "Drones et pyrotechnie",
  "Drones de fête",
  "Mapping vidéo",
] as const;

export function DirectoryClient({
  entries,
  notes,
  initialQuery = "",
  initialTrade = "Tous",
}: {
  entries: DirectoryEntry[];
  notes: string[];
  initialQuery?: string;
  initialTrade?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [trade, setTrade] = useState(TRADES.includes(initialTrade as (typeof TRADES)[number]) ? initialTrade : "Tous");

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("fr");
    return entries.filter((entry) => {
      if (trade !== "Tous" && !entry.trades.includes(trade)) return false;
      if (!needle) return true;
      return `${entry.name} ${entry.place} ${entry.offer}`.toLocaleLowerCase("fr").includes(needle);
    });
  }, [entries, query, trade]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <label className="block min-w-0 flex-1 text-sm text-slate-300">
          Nom ou pays
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Dronisos, France, Lyon…"
            className="mt-1 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-violet-300/50"
          />
        </label>
        <p className="text-sm text-slate-400">
          {visible.length.toLocaleString("fr-FR")} fiche{visible.length > 1 ? "s" : ""}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Métier">
        {TRADES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTrade(item)}
            aria-pressed={trade === item}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              trade === item
                ? "border-violet-300/50 bg-violet-400/15 text-white"
                : "border-white/10 text-slate-300 hover:text-white"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <ul className="mt-4 space-y-1 text-sm text-slate-400">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>

      {visible.length === 0 ? (
        <p className="mt-10 text-slate-300">Aucune fiche ne correspond. Le laser de spectacle et l&apos;immersif ne sont pas dans ces annuaires.</p>
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {visible.map((entry) => (
            <li key={entry.id} className="glass-panel flex flex-col gap-3 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-semibold text-white">{entry.name}</h2>
                  <p className="mt-1 text-sm text-slate-400">{entry.place}</p>
                </div>
                <p className="rounded-full border border-white/10 px-3 py-1 text-xs text-violet-100">{entry.offer}</p>
              </div>
              <p className="text-sm text-slate-300">{entry.trades.join(" · ")}</p>
              {entry.priceLabel ? <p className="text-sm text-slate-400">{entry.priceLabel}. Ce n&apos;est pas un devis Noctilis.</p> : null}
              <div className="mt-auto flex flex-wrap gap-3 text-sm">
                <a href={entry.profileUrl} className="text-violet-200 hover:text-white" rel="noopener noreferrer">
                  Fiche {entry.source}
                </a>
                {entry.website ? (
                  <a href={entry.website} className="text-slate-300 hover:text-white" rel="noopener noreferrer">
                    Site
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
