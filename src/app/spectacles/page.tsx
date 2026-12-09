import React, { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogClient } from "@/components/shows/CatalogClient";

export const metadata: Metadata = {
  title: "Spectacles",
  description:
    "Drones, lasers, mapping, immersif et robotique. Filtrez par univers, budget et événement, puis réservez.",
};

export default function SpectaclesPage() {
  return (
    <div className="ambient-mesh relative pb-20">
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-6 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Spectacles
        </h1>
        <p className="mt-3 max-w-xl text-base text-slate-300">
          Douze créations. Choisissez un univers, un budget, une occasion.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <Suspense
          fallback={
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-72 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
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
