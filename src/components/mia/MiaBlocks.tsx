"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { MiaBlock, MapPoint, QuoteModel } from "@/lib/mia/types";

export function MiaBlocks({
  blocks,
  onSend,
  onQuoteStatus,
}: {
  blocks: MiaBlock[];
  onSend: (message: string) => void;
  onQuoteStatus: (quote: QuoteModel) => void;
}) {
  return (
    <div className="mt-4 space-y-4">
      {blocks.map((block, index) => (
        <BlockView key={`${block.type}-${index}`} block={block} onSend={onSend} onQuoteStatus={onQuoteStatus} />
      ))}
    </div>
  );
}

function BlockView({
  block,
  onSend,
  onQuoteStatus,
}: {
  block: MiaBlock;
  onSend: (message: string) => void;
  onQuoteStatus: (quote: QuoteModel) => void;
}) {
  if (block.type === "suggestions") {
    return (
      <div className="flex flex-wrap gap-2">
        {block.items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onSend(item.message)}
            className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-sm text-slate-100 transition hover:border-violet-400/50"
          >
            {item.label}
          </button>
        ))}
      </div>
    );
  }
  if (block.type === "shows") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {block.items.map((show) => (
          <article key={show.slug} className="glass-panel overflow-hidden rounded-3xl">
            <div className="relative h-36">
              <Image src={show.image} alt="" fill sizes="(max-width: 768px) 100vw, 360px" className="object-cover" />
            </div>
            <div className="space-y-2 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-violet-300">Catalogue</p>
              <h3 className="font-display text-lg text-white">{show.title}</h3>
              <p className="text-sm text-slate-300">{show.subtitle}</p>
              <p className="text-sm text-slate-400">{show.providerName} · {show.city}</p>
              <p className="text-sm text-white">{show.priceLabel}</p>
              <p className="text-xs text-slate-400">{show.duration} · {show.audience} · {show.setting}</p>
              <p className="text-xs text-slate-500">{show.note}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href={`/spectacles/${show.slug}`} className="text-sm text-sky-200 hover:text-white">
                  Voir la fiche
                </Link>
                <button
                  type="button"
                  onClick={() => onSend(`Prépare une estimation pour ${show.title}.`)}
                  className="text-sm text-slate-200 hover:text-white"
                >
                  Estimer
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    );
  }
  if (block.type === "providers") {
    return (
      <div className="grid gap-3">
        {block.items.map((provider) => (
          <article key={provider.id} className="glass-panel rounded-3xl p-4">
            <div className="flex gap-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                <Image src={provider.image} alt="" fill sizes="80px" className="object-cover" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-lg text-white">{provider.name}</h3>
                <p className="text-sm text-slate-400">{provider.city} · {provider.coverage}</p>
                <p className="mt-1 text-sm text-slate-200">{provider.specialties.join(" · ")}</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-white">{provider.priceLabel}</p>
            <p className="mt-1 text-sm text-slate-300">{provider.fit}</p>
            <p className="mt-2 text-xs text-slate-500">{provider.catalogNote}</p>
            <p className="mt-1 text-xs text-slate-500">{provider.imageNote}</p>
            <ul className="mt-2 text-sm text-slate-300">
              {provider.shows.map((show) => (
                <li key={show.slug}>{show.title}</li>
              ))}
            </ul>
            {provider.certifications.length > 0 ? (
              <p className="mt-2 text-xs text-slate-500">{provider.certifications.join(" · ")}</p>
            ) : null}
          </article>
        ))}
      </div>
    );
  }
  if (block.type === "places") {
    return <PlaceCard place={block.place} />;
  }
  if (block.type === "comparison") {
    const table = block.comparison;
    return (
      <div className="glass-panel overflow-x-auto rounded-3xl p-4">
        <h3 className="font-display text-lg text-white">{table.title}</h3>
        <table className="mt-3 w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="text-slate-400">
              <th className="py-2 pr-3 font-medium">Critère</th>
              {table.columns.map((column) => (
                <th key={column.id} className="py-2 pr-3 font-medium text-white">{column.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.label} className="border-t border-white/8">
                <th className="py-2 pr-3 font-normal text-slate-400">{row.label}</th>
                {row.values.map((value, index) => (
                  <td key={`${row.label}-${index}`} className="py-2 pr-3 text-slate-100">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-slate-400">{table.comment}</p>
      </div>
    );
  }
  if (block.type === "concepts") {
    return (
      <div className="grid gap-3">
        {block.items.map((concept) => (
          <article key={concept.showSlug} className="glass-panel overflow-hidden rounded-3xl">
            <div className="relative h-40">
              <Image src={concept.image} alt="" fill sizes="(max-width: 768px) 100vw, 720px" className="object-cover" />
            </div>
            <div className="space-y-2 p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Concept</p>
              <h3 className="font-display text-xl text-white">{concept.name}</h3>
              <p className="text-sm text-slate-200">{concept.direction}</p>
              <p className="text-sm text-slate-400">{concept.pitch}</p>
              <p className="text-xs text-slate-500">{concept.imageNote}</p>
              <p className="text-sm text-white">{concept.showTitle} · {concept.providerName}</p>
              <p className="text-sm text-slate-300">{concept.budgetNote}</p>
              <ol className="list-decimal space-y-1 pl-4 text-sm text-slate-300">
                {concept.runningOrder.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <ul className="text-xs text-slate-500">
                {concept.constraints.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onSend(`Je pars sur ${concept.showTitle}.`)}
                className="text-sm text-sky-200 hover:text-white"
              >
                Partir de ce spectacle
              </button>
            </div>
          </article>
        ))}
      </div>
    );
  }
  return <QuoteCard quote={block.quote} onSend={onSend} onQuoteStatus={onQuoteStatus} />;
}

function PlaceCard({ place }: { place: Extract<MiaBlock, { type: "places" }>["place"] }) {
  const [selected, setSelected] = useState<MapPoint | null>(place.points[0] ?? null);
  return (
    <article className="glass-panel rounded-3xl p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-violet-300">Lieu</p>
      <h3 className="mt-1 font-display text-lg text-white">{place.headline}</h3>
      <p className="mt-2 text-sm text-slate-300">{place.detail}</p>
      {place.points.length > 0 ? <PointMap points={place.points} selected={selected} onSelect={setSelected} /> : null}
      {selected ? (
        <div className="mt-3 rounded-2xl border border-white/10 p-3">
          <p className="text-sm text-white">{selected.name}</p>
          <p className="text-xs text-slate-400">{selected.lat.toFixed(4)} , {selected.lng.toFixed(4)}</p>
          <p className="mt-1 text-sm text-slate-300">{selected.caption}</p>
        </div>
      ) : null}
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-slate-500">Géographie</dt>
          <dd className="text-slate-200">{place.geography}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Technique</dt>
          <dd className="text-slate-200">{place.technical}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Réglementaire</dt>
          <dd className="text-slate-200">{place.regulatory}</dd>
        </div>
      </dl>
      <ul className="mt-3 space-y-1 text-xs text-slate-400">
        {place.reminders.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </article>
  );
}

function PointMap({
  points,
  selected,
  onSelect,
}: {
  points: MapPoint[];
  selected: MapPoint | null;
  onSelect: (point: MapPoint) => void;
}) {
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const minLat = Math.min(...lats) - 0.2;
  const maxLat = Math.max(...lats) + 0.2;
  const minLng = Math.min(...lngs) - 0.2;
  const maxLng = Math.max(...lngs) + 0.2;
  const x = (lng: number) => ((lng - minLng) / (maxLng - minLng || 1)) * 320 + 16;
  const y = (lat: number) => (1 - (lat - minLat) / (maxLat - minLat || 1)) * 180 + 16;
  return (
    <svg viewBox="0 0 352 212" role="img" aria-label="Repères géographiques" className="mt-3 w-full rounded-2xl bg-[#090b12]">
      <rect x="0" y="0" width="352" height="212" fill="#090b12" />
      {points.map((point) => (
        <g key={point.id} onClick={() => onSelect(point)} className="cursor-pointer">
          <circle
            cx={x(point.lng)}
            cy={y(point.lat)}
            r={selected?.id === point.id ? 8 : 6}
            fill={selected?.id === point.id ? "#c4b5fd" : "#38bdf8"}
          />
          <text x={x(point.lng) + 10} y={y(point.lat) + 4} fill="#e2e8f0" fontSize="11">
            {point.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function QuoteCard({
  quote,
  onSend,
  onQuoteStatus,
}: {
  quote: QuoteModel;
  onSend: (message: string) => void;
  onQuoteStatus: (quote: QuoteModel) => void;
}) {
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [budget, setBudget] = useState("");
  const showTitle = quote.title.replace(/^Estimation — /, "");
  const refresh = (prefix: string) => onSend(`${prefix} Prépare une estimation pour ${showTitle}.`);

  async function download() {
    const response = await fetch(`/api/mia/quotes/${quote.id}/pdf`);
    if (!response.ok) {
      setNote("Le PDF n'est pas disponible.");
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "noctilis-estimation.pdf";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function requestValidation() {
    setPending(true);
    try {
      const response = await fetch(`/api/mia/quotes/${quote.id}/request`, { method: "POST" });
      const data = (await response.json()) as { quote?: QuoteModel; note?: string; error?: string };
      if (!response.ok || !data.quote) {
        setNote(data.error ?? "La demande n'a pas été enregistrée.");
        return;
      }
      onQuoteStatus(data.quote);
      setNote(data.note ?? "Demande enregistrée.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="glass-panel rounded-3xl p-5">
      <p className="text-xs uppercase tracking-[0.16em] text-violet-300">Estimation</p>
      <h3 className="mt-1 font-display text-xl text-white">{quote.title}</h3>
      <p className="text-sm text-slate-400">{quote.providerName}</p>
      <table className="mt-4 w-full text-sm">
        <tbody>
          {quote.lines.map((line) => (
            <tr key={line.label} className="border-t border-white/8 align-top">
              <th className="py-2 pr-3 text-left font-normal text-slate-200">
                {line.label}
                {line.note ? <span className="mt-1 block text-xs font-normal text-slate-500">{line.note}</span> : null}
              </th>
              <td className="py-2 text-right whitespace-nowrap text-white">
                {line.amountEur === null ? "Non chiffré" : `${line.amountEur.toLocaleString("fr-FR")} €`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 grid gap-1 text-sm text-slate-200">
        <p>{quote.htEur === null ? "HT : non chiffré" : `HT estimé : ${quote.htEur.toLocaleString("fr-FR")} €`}</p>
        <p>{quote.vatNote}</p>
        <p>{quote.ttcNote}</p>
        <p>
          Commission plateforme {(quote.commissionRate * 100).toLocaleString("fr-FR")} % :{" "}
          {quote.commissionEur === null ? "non calculée" : `${quote.commissionEur.toLocaleString("fr-FR")} €`}
        </p>
        <p className="text-xs text-slate-500">{quote.commissionNote}</p>
      </div>
      <p className="mt-3 text-sm text-slate-300">{quote.disclaimer}</p>
      <p className="mt-1 text-xs text-slate-500">
        {quote.status === "demande_plateforme" ? "Demande transmise à la plateforme." : "En attente de votre demande."}
      </p>
      <form
        className="mt-4 flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const amount = budget.trim();
          if (!amount) return;
          refresh(`Mon budget est de ${amount} €.`);
        }}
      >
        <label className="text-sm text-slate-300">
          Budget
          <input
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            inputMode="numeric"
            placeholder="150000"
            className="input-dark ml-2 w-28 rounded-full px-3 py-2 text-sm"
          />
        </label>
        <button type="submit" className="btn-secondary rounded-full px-4 py-2 text-sm">
          Mettre à jour
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => refresh("Ajoute le transport.")} className="rounded-full border border-white/12 px-3 py-1.5 text-sm text-slate-100">
          Ajouter le transport
        </button>
        <button type="button" onClick={() => refresh("Sans transport.")} className="rounded-full border border-white/12 px-3 py-1.5 text-sm text-slate-100">
          Retirer le transport
        </button>
        <button type="button" onClick={() => refresh("Ajoute la coordination.")} className="rounded-full border border-white/12 px-3 py-1.5 text-sm text-slate-100">
          Ajouter la coordination
        </button>
        <button type="button" onClick={() => refresh("Sans coordination.")} className="rounded-full border border-white/12 px-3 py-1.5 text-sm text-slate-100">
          Retirer la coordination
        </button>
        <button type="button" onClick={() => onSend("Compare ces ateliers.")} className="rounded-full border border-white/12 px-3 py-1.5 text-sm text-slate-100">
          Comparer les ateliers
        </button>
        <button type="button" onClick={() => refresh("Nouvelle version.")} className="rounded-full border border-white/12 px-3 py-1.5 text-sm text-slate-100">
          Nouvelle version
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={download} className="btn-secondary rounded-full px-4 py-2 text-sm">
          Télécharger le PDF
        </button>
        <button
          type="button"
          onClick={requestValidation}
          disabled={pending || quote.status === "demande_plateforme"}
          className="btn-primary rounded-full px-4 py-2 text-sm disabled:opacity-60"
        >
          {quote.status === "demande_plateforme" ? "Demande enregistrée" : "Demander la validation"}
        </button>
      </div>
      {note ? <p className="mt-2 text-sm text-sky-200">{note}</p> : null}
    </article>
  );
}
