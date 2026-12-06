import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { CatalogClient } from "@/components/shows/CatalogClient";

export const metadata: Metadata = {
  title: "Nos spectacles — Drones, Lasers, Mapping & Expériences Immersives",
  description:
    "Explorez le catalogue NOCTILIS : 12 spectacles technologiques et lumineux filtrables par univers, budget et type d'événement. Devis sur mesure sous 24h.",
};

export default function SpectaclesPage() {
  return (
    <div className="ambient-mesh relative pb-24">
      <section className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 lg:pt-20">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>Catalogue curaté · 12 productions originales</span>
            </div>
            <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Explorez nos spectacles{" "}
              <span className="text-gradient-luminous">
                d&apos;exception.
              </span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Comparez nos productions de drones lumineux, lasers volumétriques,
              mapping architectural, installations interactives et robotique
              scénique. Chaque spectacle est adaptable à votre lieu et à votre
              identité.
            </p>
          </div>

          <Link
            href="/reserver"
            className="btn-secondary inline-flex shrink-0 items-center gap-2 self-start rounded-full px-5 py-3 text-sm font-semibold lg:self-end"
          >
            <span>Besoin d&apos;un spectacle sur mesure ?</span>
            <ArrowUpRight className="h-4 w-4 text-sky-400" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <Suspense
          fallback={
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-96 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
                />
              ))}
            </div>
          }
        >
          <CatalogClient />
        </Suspense>
      </section>
    </div>
  );
}
