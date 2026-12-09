import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { EnterpriseQuoteForm } from "@/components/forms/EnterpriseQuoteForm";

export const metadata: Metadata = {
  title: "Entreprises",
  description:
    "Devis pour une entreprise ou une collectivité : convention, lancement, inauguration, festival.",
};

const CASES = [
  { href: "/spectacles?evenement=entreprise", label: "Convention" },
  { href: "/spectacles?evenement=lancement-produit", label: "Lancement" },
  { href: "/spectacles?evenement=inauguration", label: "Inauguration" },
  { href: "/spectacles?evenement=collectivite", label: "Ville" },
  { href: "/spectacles?evenement=festival", label: "Festival" },
];

export default function EntreprisesPage() {
  return (
    <div className="ambient-mesh relative pb-20">
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-6 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Entreprises
        </h1>
        <p className="mt-3 max-w-xl text-base text-slate-300">
          Une marque, une agence, une ville. Même catalogue, devis dédié.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {CASES.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-sm text-slate-100 transition hover:border-sky-400/40"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <section id="devis-professionnel" className="mx-auto max-w-3xl px-5 sm:px-8">
        <EnterpriseQuoteForm />
      </section>
    </div>
  );
}
