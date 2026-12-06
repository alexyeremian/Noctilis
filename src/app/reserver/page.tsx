import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { BookingForm } from "@/components/forms/BookingForm";

export const metadata: Metadata = {
  title: "Réserver un spectacle & Demander un devis",
  description:
    "Configurez votre demande de réservation ou de devis personnalisé sur NOCTILIS : drones lumineux, lasers, mapping vidéo, installations immersives. Réponse sous 24h.",
};

export default function ReserverPage() {
  return (
    <div className="ambient-mesh relative pb-24">
      <section className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 lg:pt-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>Réservation & Devis sur mesure</span>
          </div>
          <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Donnez vie à votre{" "}
            <span className="text-gradient-luminous">prochain spectacle.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Indiquez le format souhaité, la date et le lieu de votre événement.
            Nos producteurs vérifient la disponibilité des équipes et la
            faisabilité du site sous 24 heures ouvrées.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <Suspense
          fallback={
            <div className="h-[520px] animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]" />
          }
        >
          <BookingForm />
        </Suspense>
      </section>
    </div>
  );
}
