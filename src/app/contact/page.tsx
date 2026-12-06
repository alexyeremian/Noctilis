import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from "lucide-react";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = {
  title: "Contact — Parlons de votre événement",
  description:
    "Contactez le bureau de production NOCTILIS à Paris pour toute question technique, repérage de site ou demande de partenariat.",
};

export default function ContactPage() {
  return (
    <div className="ambient-mesh relative pb-24">
      <section className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 lg:pt-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>Bureau de production Paris</span>
          </div>
          <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Échangeons autour de{" "}
            <span className="text-gradient-luminous">votre projet.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Nos producteurs et directeurs techniques répondent à toutes vos
            interrogations sur la faisabilité d&apos;un lieu, les délais ou les
            créations sur mesure.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Coordonnées directes */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="glass-panel rounded-3xl p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-white">
                Coordonnées directes
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/10 text-violet-300">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-400">Téléphone production</p>
                    <a
                      href="tel:+33186954210"
                      className="font-medium text-white transition hover:text-sky-300"
                    >
                      +33 1 86 95 42 10
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-400">E-mail</p>
                    <a
                      href="mailto:contact@noctilis.fr"
                      className="font-medium text-white transition hover:text-sky-300"
                    >
                      contact@noctilis.fr
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/10 text-violet-300">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-400">Studio & siège</p>
                    <p className="font-medium text-white">
                      14 Rue de Turenne, 75004 Paris
                    </p>
                    <p className="text-xs text-slate-400">
                      Antennes partenaires à Lyon, Bordeaux, Nice & Genève
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-400">Horaires du bureau</p>
                    <p className="font-medium text-white">
                      Lun – Ven · 9h00 à 19h30
                    </p>
                    <p className="text-xs text-slate-400">
                      Astreinte régie 7j/7 pour les productions confirmées
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
                Vous avez déjà une date ?
              </p>
              <p className="mt-2 text-sm text-slate-300">
                Utilisez notre formulaire de réservation pour consulter les
                créneaux disponibles et recevoir un devis chiffré plus
                rapidement.
              </p>
              <Link
                href="/reserver"
                className="btn-secondary mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
              >
                <span>Accéder au parcours devis</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-violet-300" />
              </Link>
            </div>
          </aside>

          {/* Formulaire contact */}
          <div className="lg:col-span-8">
            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  );
}
