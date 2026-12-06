import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  FileCheck2,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";
import { SHOW_CATEGORIES } from "@/data/categories";
import { getFeaturedShows } from "@/data/shows";
import { ShowCard } from "@/components/shows/ShowCard";

const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    title: "Explorez & comparez",
    description:
      "Parcourez nos cinq univers artistiques, filtrez par budget, jauge ou format d'événement et consultez les fiches techniques détaillées.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Cadrez votre projet",
    description:
      "Sélectionnez un créneau indicatif et partagez le lieu, la date et vos ambitions. Un producteur Noctilis vous répond sous 24 heures ouvrées.",
    icon: FileCheck2,
  },
  {
    number: "03",
    title: "Production clé en main",
    description:
      "Direction artistique, prévisualisation 3D, dossiers réglementaires DGAC et coordination technique : nous orchestrons chaque détail jusqu'au jour J.",
    icon: Wand2,
  },
];

const WHY_US_PILLARS = [
  {
    title: "Prestations originales",
    description:
      "Chaque spectacle est sélectionné pour son pouvoir d'émerveillement, sa singularité esthétique et sa capacité à être personnalisé aux couleurs de votre événement.",
    icon: Sparkles,
  },
  {
    title: "Prestataires sélectionnés",
    description:
      "Nous collaborons exclusivement avec des studios européens certifiés (DGAC vol de nuit, artificiers F4-T2, Laser Safety Officers, assurances RC événementielles).",
    icon: ShieldCheck,
  },
  {
    title: "Accompagnement personnalisé",
    description:
      "Un interlocuteur production unique suit votre projet de l'étude de faisabilité du lieu jusqu'aux répétitions techniques et au déclenchement en direct.",
    icon: Users,
  },
  {
    title: "Solutions pour tous types d'événements",
    description:
      "D'un dîner privé de 60 convives sous verrière à un festival rassemblant 80 000 spectateurs, nos formats s'adaptent aux lieux intérieurs comme extérieurs.",
    icon: Layers,
  },
];

export default function HomePage() {
  const featuredShows = getFeaturedShows();

  return (
    <div className="relative">
      {/* HERO IMMERSIF */}
      <section className="relative isolate flex min-h-[86vh] items-center overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 -z-20">
          <Image
            src="/images/hero-drones.jpg"
            alt="Essaim de drones lumineux formant une constellation violette et bleue au-dessus d'un domaine nocturne"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center scale-[1.02]"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-b from-[#05060a]/75 via-[#05060a]/55 to-[#05060a]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#05060a]/90 via-[#05060a]/50 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 -z-10 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]"
        />

        <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#05060a]/65 px-4 py-1.5 text-xs font-medium text-violet-200 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_12px_#38bdf8]" />
              <span>NOCTILIS · Haute Scénographie & Spectacles Technologiques</span>
            </div>

            <h1 className="mt-7 font-display text-4xl font-semibold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[4.15rem]">
              Faites de votre événement un spectacle inoubliable.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-200/90 sm:text-xl">
              Découvrez et réservez des expériences spectaculaires qui
              repoussent les limites de l&apos;événementiel.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/spectacles"
                className="btn-primary inline-flex items-center gap-2.5 rounded-full px-7 py-4 text-sm font-semibold sm:text-base"
              >
                <span>Découvrir les spectacles</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/reserver"
                className="btn-secondary inline-flex items-center gap-2.5 rounded-full px-7 py-4 text-sm font-semibold sm:text-base"
              >
                <span>Obtenir un devis</span>
                <ArrowUpRight className="h-4 w-4 text-sky-400" />
              </Link>
            </div>
          </div>

          {/* Bandeau repères de réassurance */}
          <div className="mt-16 grid grid-cols-2 gap-4 border-t border-white/12 pt-8 sm:grid-cols-4 lg:mt-24">
            {[
              { value: "12", label: "Productions exclusives vérifiées" },
              { value: "40 à 1 000", label: "Drones synchronisés indoor & outdoor" },
              { value: "< 24 h", label: "Réponse d'un producteur dédié" },
              { value: "100 %", label: "Conformité DGAC, LSO & F4-T2" },
            ].map((stat) => (
              <div key={stat.label} className="space-y-1">
                <p className="font-mono text-2xl font-semibold text-white sm:text-3xl">
                  {stat.value}
                </p>
                <p className="text-xs leading-snug text-slate-300/80 sm:text-sm">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION CATÉGORIES (5 cartes visuelles cliquables) */}
      <section className="ambient-mesh relative py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">
                Nos cinq univers
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Des formats spectaculaires pour chaque scène, du ciel aux
                façades.
              </h2>
            </div>
            <Link
              href="/spectacles"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300 transition hover:text-white"
            >
              <span>Explorer tout le catalogue</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-6">
            {SHOW_CATEGORIES.map((category, index) => {
              const spanClass =
                index < 2 ? "md:col-span-3" : "md:col-span-2";
              return (
                <Link
                  key={category.slug}
                  href={`/spectacles?categorie=${category.slug}`}
                  className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b0d16] transition duration-500 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-[0_24px_60px_-24px_rgba(139,92,246,0.45)] ${spanClass}`}
                >
                  <div
                    className={`relative w-full overflow-hidden ${
                      index < 2 ? "aspect-[16/10]" : "aspect-[16/11]"
                    }`}
                  >
                    <Image
                      src={category.image}
                      alt={category.name}
                      fill
                      sizes={
                        index < 2
                          ? "(max-width: 768px) 100vw, 50vw"
                          : "(max-width: 768px) 100vw, 33vw"
                      }
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#05060a] via-[#05060a]/45 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-sky-300">
                          {category.tagline}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition group-hover:border-violet-400 group-hover:bg-violet-500/30">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                        {category.name}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-300">
                        {category.description}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION SPECTACLES POPULAIRES */}
      <section className="relative border-t border-white/[0.08] bg-[#070911] py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-300">
                Sélection de la maison
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Spectacles populaires
              </h2>
              <p className="mt-3 text-base text-slate-400">
                Nos productions les plus plébiscitées pour les galas,
                lancements de marque, célébrations privées et grands
                rassemblements publics.
              </p>
            </div>
            <Link
              href="/spectacles"
              className="btn-secondary inline-flex items-center gap-2 self-start rounded-full px-5 py-2.5 text-sm font-semibold md:self-end"
            >
              <span>Voir les 12 spectacles</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredShows.map((show) => (
              <ShowCard key={show.slug} show={show} />
            ))}
          </div>
        </div>
      </section>

      {/* APERÇU COMMENT ÇA MARCHE */}
      <section className="relative border-t border-white/[0.08] py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-14 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">
                Méthodologie fluide
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Comment ça marche ?
              </h2>
              <p className="mt-3 text-base text-slate-400">
                De la première étincelle d&apos;idée au décompte final en
                régie, un parcours transparent et maîtrisé.
              </p>
            </div>

            <Link
              href="/comment-ca-marche"
              className="btn-secondary inline-flex items-center gap-2 self-start rounded-full px-5 py-2.5 text-sm font-semibold md:self-end"
            >
              <span>Découvrir tout le processus</span>
              <ArrowUpRight className="h-4 w-4 text-violet-300" />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="glass-panel relative overflow-hidden rounded-3xl p-7"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/12 text-violet-300">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-2xl font-semibold text-white/20">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* POURQUOI NOUS CHOISIR */}
      <section className="relative border-t border-white/[0.08] bg-[#070911] py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-300">
              L&apos;exigence Noctilis
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Pourquoi nous choisir ?
            </h2>
            <p className="mt-3 text-base text-slate-400">
              Nous combinons la créativité de studios avant-gardistes et la
              rigueur d&apos;une maison de production dédiée aux événements
              majeurs.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_US_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="glass-panel glass-panel-hover rounded-2xl p-6"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/25 bg-gradient-to-br from-violet-500/20 to-sky-500/15 text-sky-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION FINALE CTA */}
      <section className="relative overflow-hidden border-t border-white/10 py-24 lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_50%,rgba(139,92,246,0.2),transparent_70%)]"
        />

        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="glass-panel relative overflow-hidden rounded-[2rem] px-7 py-14 text-center sm:px-14 sm:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 right-12 h-64 w-64 rounded-full bg-sky-500/15 blur-[90px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-violet-500/20 blur-[90px]"
            />

            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-violet-300">
              Étude personnalisée & gratuite
            </p>
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Votre prochain événement mérite l&apos;exceptionnel.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              Partagez votre date, votre lieu et l&apos;émotion que vous
              souhaitez créer. Notre équipe conçoit une recommandation artistique
              et budgétaire sur mesure sous 24 heures ouvrées.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/reserver"
                className="btn-primary inline-flex items-center gap-2.5 rounded-full px-8 py-4 text-sm font-semibold sm:text-base"
              >
                <span>Demander un devis personnalisé</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/entreprises"
                className="btn-secondary inline-flex items-center gap-2 rounded-full px-7 py-4 text-sm font-semibold sm:text-base"
              >
                <span>Espace entreprises & collectivités</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
