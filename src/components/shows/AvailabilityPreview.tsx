"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, Sparkles } from "lucide-react";
import type { AvailabilitySlot } from "@/lib/types";

interface AvailabilityPreviewProps {
  showSlug: string;
  selectedDate?: string;
  onSelectDate?: (isoDate: string) => void;
  compact?: boolean;
  allowBooking?: boolean;
}

interface AvailabilityResponse {
  showSlug: string;
  leadTimeDays: number;
  providerName: string;
  slots: AvailabilitySlot[];
}

export function AvailabilityPreview({
  showSlug,
  selectedDate,
  onSelectDate,
  compact = false,
  allowBooking = true,
}: AvailabilityPreviewProps) {
  const [data, setData] = useState<AvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    fetch(
      `/api/availability?show=${encodeURIComponent(showSlug)}&count=${
        compact ? 6 : 8
      }`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json: AvailabilityResponse | null) => {
        if (active && json) {
          setData(json);
        }
      })
      .catch(() => {
        // Garde l'état neutre si hors ligne
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showSlug, compact]);

  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-sky-400" />
          <h3 className="font-display text-sm font-semibold text-white">
            Créneaux indicatifs prestataire
          </h3>
        </div>
        {data && (
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[0.7rem] text-slate-300">
            <Clock className="h-3 w-3 text-violet-400" />
            Préavis conseillé : {data.leadTimeDays} j
          </span>
        )}
      </div>

      <p className="mt-1.5 text-xs text-slate-400">
        {data
          ? `Planning indicatif de ${data.providerName}. Sélectionnez une date pour pré-remplir votre demande d'option.`
          : "Chargement des prochains créneaux techniques..."}
      </p>

      {loading ? (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {Array.from({ length: compact ? 6 : 8 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-white/[0.06] bg-white/[0.03]"
            />
          ))}
        </div>
      ) : (
        <div
          className={`mt-4 grid gap-2.5 ${
            compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
          }`}
        >
          {data?.slots.map((slot) => {
            const isBooked = slot.status === "booked";
            const isLimited = slot.status === "limited";
            const isSelected = selectedDate === slot.date;

            const badge = isBooked
              ? {
                  dot: "bg-rose-400",
                  label: "Complet",
                  style:
                    "border-white/[0.06] bg-white/[0.02] opacity-55 cursor-not-allowed",
                }
              : isLimited
                ? {
                    dot: "bg-amber-400",
                    label: "Dernière équipe",
                    style: isSelected
                      ? "border-violet-400 bg-violet-500/20"
                      : "border-amber-400/25 bg-amber-500/[0.05] hover:border-amber-400/55",
                  }
                : {
                    dot: "bg-emerald-400",
                    label: "Disponible",
                    style: isSelected
                      ? "border-violet-400 bg-violet-500/20"
                      : "border-white/10 bg-white/[0.03] hover:border-violet-400/50 hover:bg-violet-500/[0.08]",
                  };

            const content = (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[0.68rem] font-medium uppercase tracking-wider text-slate-400">
                    {slot.dayName}
                  </span>
                  <span
                    className={`h-2 w-2 rounded-full ${badge.dot}`}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 font-mono text-xs font-semibold text-white">
                  {slot.label}
                </p>
                <p className="mt-0.5 text-[0.66rem] text-slate-400">
                  {isSelected ? "Date sélectionnée" : badge.label}
                </p>
              </>
            );

            if (onSelectDate) {
              return (
                <button
                  key={slot.date}
                  type="button"
                  disabled={isBooked}
                  onClick={() => onSelectDate(slot.date)}
                  title={slot.note}
                  className={`rounded-xl border p-2.5 text-left transition ${badge.style}`}
                >
                  {content}
                </button>
              );
            }

            if (isBooked) {
              return (
                <div
                  key={slot.date}
                  title={slot.note}
                  className={`rounded-xl border p-2.5 text-left ${badge.style}`}
                >
                  {content}
                </div>
              );
            }

            if (!allowBooking) {
              return (
                <div
                  key={slot.date}
                  title={slot.note}
                  className={`rounded-xl border p-2.5 text-left ${badge.style}`}
                >
                  {content}
                </div>
              );
            }

            return (
              <Link
                key={slot.date}
                href={`/reserver?spectacle=${showSlug}&date=${slot.date}`}
                title={slot.note}
                className={`block rounded-xl border p-2.5 text-left transition ${badge.style}`}
              >
                {content}
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-white/[0.07] pt-3 text-[0.7rem] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          Option 72h sans engagement
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
          Autre date ? Indiquez-la librement dans le formulaire
        </span>
      </div>
    </div>
  );
}
