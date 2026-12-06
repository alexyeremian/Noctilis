import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileText,
  Landmark,
  Megaphone,
  Music2,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { EnterpriseQuoteForm } from "@/components/forms/EnterpriseQuoteForm";

export const metadata: Metadata = {
  title: "Pour les entreprises, collectivités & grands événements",
  description:
    "Conventions, inaugurations, lancements de produits, festivals et célébrations municipales : NOCTILIS produit des spectacles technologiques clés en main pour les organisations exigeantes.",
};

const PRO_USE_CASES = [
  {
    title: "Événements d'entreprise",
    description:
      "Conventions annuelles, soirées de gala, remises de prix et séminaires de direction sublimés par des micro-drones indoor, bras robotiques ou lasers synchronisés.",
    icon: Building2,
    tag: "Corporate & Galas",
    recommendedSlug: "automata-symphonie",
  },
  {
    title: "Inaugurations",
    description:
      "Révélez un siège social, un hôtel cinq étoiles ou un ouvrage architectural grâce au video mapping monumental ou à une fresque de drones lumineux.",
    icon: Sparkles,
    tag: "Patrimoine & Architecture",
    recommendedSlug: "facade-vivante",
  },
  {
    title: "Lancements de produits",
    description:
      "Créez un moment médiatique viral autour d'une keynote holographique, d'une révélation automobile en lévitation ou d'un parcours lumineux interactif.",
    icon: Rocket,
    tag: "Keynote & Reveal",
    recommendedSlug: "odyssee-holographique",
  },
  {
    title: "Festivals",
    description:
      "Amplifiez vos têtes d'affiche et clôtures de scènes avec nos shows laser grand format, drones pyrotechniques et écrans d'eau géants synchronisés live.",
    icon: Music2,
    tag: "Scènes & Arènes",
    recommendedSlug: "horizon-cinetique",
  },
  {
    title: "Événements municipaux",
    description:
      "Offrez aux citoyens des fêtes nationales, illuminations hivernales ou commémorations silencieuses, durables et sans retombée pyrotechnique lourde.",
    icon: Landmark,
    tag: "Villes & Territoires",
    recommendedSlug: "constellation-imperiale",
  },
  {
    title: "Grands rassemblements",
    description:
      "Cérémonies sportives, salons internationaux et expositions universelles orchestrés par des équipes habituées aux jauges de 10 000 à 150 000 spectateurs.",
    icon: Users,
    tag: "Jauges XXL",
    recommendedSlug: "eclipse-pyrotechnique",
  },
];

const PRODUCTION_GUARANTEES = [
  "Interlocuteur directeur de production unique du brief au démontage",
  "Dossiers administratifs DGAC, préfectures, mairies et plans de sécurité inclus",
  "Prévisualisation 3D photoréaliste validée par vos équipes com & direction",
  "Facturation professionnelle, marchés publics (Chorus Pro) et accords de confidentialité NDA",
  "Assurances RC exploitation & événementielle jusqu'à 10 M€ par production",
  "Captation vidéo multi-caméras et kit presse disponibles en option",
];

export default function EntreprisesPage() {
  return (
    <div className="ambient-mesh relative pb-24">
      {/* Hero B2B */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1 text-xs font-medium text-sky-200">
              <Megaphone className="h-3.5 w-3.5 text-violet-300" />
              <span>NOCTILIS Pro · Entreprises, Agences & Collectivités</span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Des productions spectaculaires conçues pour{" "}
              <span className="text-gradient-luminous">
                l&apos;impact de votre marque.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Qu&apos;il s&apos;agisse d&apos;une convention internationale,
              d&apos;un lancement de produit mondial ou d&apos;une célébration
              municipale, nos équipes associent direction artistique sur mesure
              et ingénierie de sécurité irréprochable.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#devis-professionnel"
                className="btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                <span>Demander un devis pro</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <Link
                href="/spectacles"
                className="btn-secondary inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
              >
                <span>Parcourir le catalogue</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="glass-panel relative overflow-hidden rounded-3xl p-2">
              <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl bg-[#090b13]">
                <Image
                  src="/images/show-tech-holo-keynote.jpg"
                  alt="Révélation holographique 3D lors d'un lancement de produit corporate"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05060a]/85 via-transparent to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">
                    Direction artistique & Production clé en main
                  </span>
                  <span className="rounded-full border border-white/15 bg-[#05060a]/75 px-2.5 py-1 font-mono text-[0.7rem] text-sky-300 backdrop-blur-md">
                    B2B & Public
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Cas d'usage institutionnels & commerciaux */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">
            Domaines d&apos;intervention
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Une réponse calibrée pour chaque format d&apos;événement
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PRO_USE_CASES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="glass-panel glass-panel-hover flex flex-col rounded-2xl p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/12 text-violet-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[0.68rem] font-medium text-slate-300">
                    {item.tag}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-400">
                  {item.description}
                </p>

                <Link
                  href={`/spectacles/${item.recommendedSlug}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 transition hover:text-white"
                >
                  <span>Voir un format recommandé</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* Garanties & Formulaire devis pro */}
      <section
        id="devis-professionnel"
        className="mx-auto max-w-7xl px-5 pt-6 sm:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-5">
            <div className="glass-panel rounded-3xl p-7">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
                <ShieldCheck className="h-4 w-4 text-violet-400" />
                <span>Standards de production</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-white">
                Zéro aléa technique, 100 % conformité
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Nous parlons le langage des directions de communication, des
                agences événementielles et des services culturels municipaux.
              </p>

              <ul className="mt-6 space-y-3.5">
                {PRODUCTION_GUARANTEES.map((guarantee) => (
                  <li
                    key={guarantee}
                    className="flex items-start gap-2.5 text-sm text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <span>{guarantee}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
                <FileText className="h-4 w-4" />
                <span>Appels d&apos;offres & Agences</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Vous répondez à une compétition ou préparez un marché public ?
                Nous fournissons dossiers techniques, notes méthodologiques,
                visuels d&apos;intention et budgets en marque blanche.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <EnterpriseQuoteForm />
          </div>
        </div>
      </section>
    </div>
  );
}
