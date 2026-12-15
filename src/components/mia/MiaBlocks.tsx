"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Stagger, TiltCard, staggerItem } from "@/components/mia/ui/motion";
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
      <Stagger className="flex flex-wrap gap-2">
        {block.items.map((item) => (
          <motion.button
            key={item.label}
            variants={staggerItem}
            type="button"
            onClick={() => onSend(item.message)}
            className="mia-chip px-3.5 py-1.5 text-sm"
          >
            {item.label}
          </motion.button>
        ))}
      </Stagger>
    );
  }
  if (block.type === "shows") {
    return (
      <Stagger className="grid gap-3 sm:grid-cols-2">
        {block.items.map((show) => (
          <TiltCard key={show.slug} className="overflow-hidden">
            <div className="relative h-40 overflow-hidden rounded-t-[1.5rem]">
              <Image
                src={show.image}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 360px"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0c15] via-[#0a0c15]/20 to-transparent" />
              <p className="absolute bottom-3 left-4 rounded-full bg-black/40 px-2.5 py-1 text-xs text-white backdrop-blur">
                {show.priceLabel}
              </p>
            </div>
            <div className="space-y-2 p-4" style={{ transform: "translateZ(24px)" }}>
              <p className="mia-eyebrow">Catalogue · {show.setting}</p>
              <h3 className="font-display text-lg text-white">{show.title}</h3>
              <p className="text-sm text-slate-300">{show.subtitle}</p>
              <p className="text-sm text-slate-400">{show.providerName} · {show.city}</p>
              <p className="text-xs text-slate-400">{show.duration} · {show.audience}</p>
              <p className="text-xs text-slate-500">{show.note}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href={`/spectacles/${show.slug}`} className="mia-chip mia-focus px-3 py-1 text-sm">
                  Voir la fiche
                </Link>
                <button
                  type="button"
                  onClick={() => onSend(`Prépare une estimation pour ${show.title}.`)}
                  className="mia-chip px-3 py-1 text-sm"
                >
                  Estimer
                </button>
              </div>
            </div>
          </TiltCard>
        ))}
      </Stagger>
    );
  }
  if (block.type === "providers") {
    return (
      <Stagger className="grid gap-3">
        {block.items.map((provider) => (
          <TiltCard key={provider.id} depth={4} className="p-4">
            <div className="flex gap-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                <Image src={provider.image} alt="" fill sizes="80px" className="object-cover" />
              </div>
              <div className="min-w-0">
                <p className="mia-eyebrow">Atelier</p>
                <h3 className="font-display text-lg text-white">{provider.name}</h3>
                <p className="text-sm text-slate-400">{provider.city} · {provider.coverage}</p>
                <p className="mt-1 text-sm text-slate-200">{provider.specialties.join(" · ")}</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-white">{provider.priceLabel}</p>
            <p className="mt-1 text-sm text-slate-300">{provider.fit}</p>
            <p className="mt-2 text-xs text-slate-500">{provider.catalogNote}</p>
            <p className="mt-1 text-xs text-slate-500">{provider.imageNote}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-xs text-slate-300">
              {provider.shows.map((show) => (
                <li key={show.slug} className="rounded-full border border-white/10 px-2 py-0.5">{show.title}</li>
              ))}
            </ul>
            {provider.certifications.length > 0 ? (
              <p className="mt-2 text-xs text-slate-500">{provider.certifications.join(" · ")}</p>
            ) : null}
          </TiltCard>
        ))}
      </Stagger>
    );
  }
  if (block.type === "places") {
    return (
      <Stagger>
        <PlaceCard place={block.place} />
      </Stagger>
    );
  }
  if (block.type === "comparison") {
    const table = block.comparison;
    return (
      <Stagger>
        <TiltCard depth={2} className="overflow-x-auto p-4" as="div">
          <p className="mia-eyebrow">Comparatif</p>
          <h3 className="mt-1 font-display text-lg text-white">{table.title}</h3>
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
              {table.rows.map((row, rowIndex) => (
                <motion.tr
                  key={row.label}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * rowIndex, duration: 0.35 }}
                  className="border-t border-white/8"
                >
                  <th className="py-2 pr-3 font-normal text-slate-400">{row.label}</th>
                  {row.values.map((value, index) => (
                    <td key={`${row.label}-${index}`} className="py-2 pr-3 text-slate-100">
                      {value}
                    </td>
                  ))}
                </motion.tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-slate-400">{table.comment}</p>
        </TiltCard>
      </Stagger>
    );
  }
  if (block.type === "concepts") {
    return (
      <Stagger className="grid gap-3 md:grid-cols-3">
        {block.items.map((concept) => (
          <TiltCard key={concept.showSlug} className="flex flex-col overflow-hidden">
            <div className="relative h-36 overflow-hidden rounded-t-[1.5rem]">
              <Image
                src={concept.image}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 300px"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0c15] to-transparent" />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <p className="mia-eyebrow text-sky-300/80">Direction</p>
              <h3 className="font-display text-xl text-white">{concept.name}</h3>
              <p className="text-sm text-slate-200">{concept.direction}</p>
              <p className="text-sm text-slate-400">{concept.pitch}</p>
              <p className="text-sm text-white">{concept.showTitle} · {concept.providerName}</p>
              <p className="text-xs text-slate-400">{concept.budgetNote}</p>
              <details className="text-sm text-slate-300">
                <summary className="cursor-pointer text-slate-400">Déroulé et contraintes</summary>
                <ol className="mt-2 list-decimal space-y-1 pl-4">
                  {concept.runningOrder.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <ul className="mt-2 text-xs text-slate-500">
                  {concept.constraints.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
              <p className="text-xs text-slate-500">{concept.imageNote}</p>
              <button
                type="button"
                onClick={() => onSend(`Je pars sur ${concept.showTitle}.`)}
                className="mia-chip mt-auto self-start px-3 py-1 text-sm"
              >
                Partir de ce spectacle
              </button>
            </div>
          </TiltCard>
        ))}
      </Stagger>
    );
  }
  return (
    <Stagger>
      <QuoteCard quote={block.quote} onSend={onSend} onQuoteStatus={onQuoteStatus} />
    </Stagger>
  );
}

function PlaceCard({ place }: { place: Extract<MiaBlock, { type: "places" }>["place"] }) {
  const [selected, setSelected] = useState<MapPoint | null>(place.points[0] ?? null);
  return (
    <TiltCard depth={2} className="p-4" as="div">
      <p className="mia-eyebrow">Lieu</p>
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
    </TiltCard>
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
  const reduce = useReducedMotion();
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
          {reduce ? null : (
            <motion.circle
              cx={x(point.lng)}
              cy={y(point.lat)}
              r={6}
              fill="none"
              stroke="#38bdf8"
              initial={{ r: 6, opacity: 0.8 }}
              animate={{ r: 18, opacity: 0 }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
            />
          )}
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
    <TiltCard depth={2} className="p-5" as="div">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mia-eyebrow text-violet-300/90">Estimation</p>
          <h3 className="mt-1 font-display text-xl text-white">{quote.title}</h3>
          <p className="text-sm text-slate-400">{quote.providerName}</p>
        </div>
        <p className="text-right font-display text-2xl text-white">
          {quote.htEur === null ? "Sur devis" : `${quote.htEur.toLocaleString("fr-FR")} €`}
          <span className="block text-xs font-normal text-slate-500">HT estimé</span>
        </p>
      </div>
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
        <button type="button" onClick={() => refresh("Ajoute le transport.")} className="mia-chip px-3 py-1.5 text-sm">
          Ajouter le transport
        </button>
        <button type="button" onClick={() => refresh("Sans transport.")} className="mia-chip px-3 py-1.5 text-sm">
          Retirer le transport
        </button>
        <button type="button" onClick={() => refresh("Ajoute la coordination.")} className="mia-chip px-3 py-1.5 text-sm">
          Ajouter la coordination
        </button>
        <button type="button" onClick={() => refresh("Sans coordination.")} className="mia-chip px-3 py-1.5 text-sm">
          Retirer la coordination
        </button>
        <button type="button" onClick={() => onSend("Compare ces ateliers.")} className="mia-chip px-3 py-1.5 text-sm">
          Comparer les ateliers
        </button>
        <button type="button" onClick={() => refresh("Nouvelle version.")} className="mia-chip px-3 py-1.5 text-sm">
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
    </TiltCard>
  );
}
