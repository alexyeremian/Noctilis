import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { NoctilisLogo } from "@/components/brand/NoctilisLogo";
import { SHOW_CATEGORIES } from "@/data/categories";

export function Footer() {
  return (
    <footer className="relative border-t border-white/10 bg-[#040509] text-slate-300">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Marque */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="inline-block">
              <NoctilisLogo />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Plateforme de curation, de production et de réservation de
              spectacles technologiques et lumineux sur mesure. Nous réunissons
              les meilleurs studios européens de drones, lasers, mapping et
              scénographie immersive.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span>Prestataires certifiés DGAC, LSO & F4-T2</span>
            </div>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-white">
              Plateforme
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="text-slate-400 transition hover:text-white">
                  Accueil
                </Link>
              </li>
              <li>
                <Link
                  href="/spectacles"
                  className="text-slate-400 transition hover:text-white"
                >
                  Nos spectacles
                </Link>
              </li>
              <li>
                <Link
                  href="/entreprises"
                  className="text-slate-400 transition hover:text-white"
                >
                  Pour les entreprises
                </Link>
              </li>
              <li>
                <Link
                  href="/comment-ca-marche"
                  className="text-slate-400 transition hover:text-white"
                >
                  Comment ça marche ?
                </Link>
              </li>
              <li>
                <Link
                  href="/reserver"
                  className="text-slate-400 transition hover:text-white"
                >
                  Réserver / Devis
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-slate-400 transition hover:text-white"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Univers */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-white">
              Nos univers
            </h3>
            <ul className="space-y-2.5 text-sm">
              {SHOW_CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/spectacles?categorie=${category.slug}`}
                    className="text-slate-400 transition hover:text-white"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coordonnées */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-white">
              Production & Conciergerie
            </h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                <span>14 Rue de Turenne, 75004 Paris · Interventions France & Europe</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-sky-400" />
                <a
                  href="tel:+33186954210"
                  className="transition hover:text-white"
                >
                  +33 1 86 95 42 10
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-violet-400" />
                <a
                  href="mailto:contact@noctilis.fr"
                  className="transition hover:text-white"
                >
                  contact@noctilis.fr
                </a>
              </li>
            </ul>
            <p className="text-xs text-slate-500">
              Réponse garantie sous 24 heures ouvrées par un producteur dédié.
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-7 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} NOCTILIS SAS. Tous droits réservés.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/comment-ca-marche" className="transition hover:text-slate-300">
              Sécurité & DGAC
            </Link>
            <Link href="/entreprises" className="transition hover:text-slate-300">
              Grands comptes & Collectivités
            </Link>
            <Link href="/contact" className="transition hover:text-slate-300">
              Mentions & Confidentialité
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
