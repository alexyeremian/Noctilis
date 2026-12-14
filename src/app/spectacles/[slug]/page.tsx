import React from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe2,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { SHOWS, getRelatedShows, getShowBySlug } from "@/data/shows";
import { getSession } from "@/lib/auth/session";
import { ShowGallery } from "@/components/shows/ShowGallery";
import { ShowCard } from "@/components/shows/ShowCard";
import { AvailabilityPreview } from "@/components/shows/AvailabilityPreview";
import { paymentGateway } from "@/lib/payments";
import {
  SITE_NAME,
  buildBreadcrumbJsonLd,
  buildShowJsonLd,
} from "@/lib/seo";

interface ShowDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return SHOWS.map((show) => ({ slug: show.slug }));
}

export async function generateMetadata({
  params,
}: ShowDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const show = getShowBySlug(slug);

  if (!show) {
    return {
      title: "Spectacle introuvable",
    };
  }

  return {
    title: `${show.title} — ${show.categoryLabel}`,
    description: `${show.subtitle}. ${show.shortDescription} ${show.priceLabel}.`,
    openGraph: {
      title: `${show.title} | ${SITE_NAME}`,
      description: show.shortDescription,
      images: [
        {
          url: show.coverImage,
          width: 1408,
          height: 768,
          alt: show.title,
        },
      ],
    },
  };
}

export default async function ShowDetailPage({ params }: ShowDetailPageProps) {
  const { slug } = await params;
  const show = getShowBySlug(slug);

  if (!show) {
    notFound();
  }

  const viewer = await getSession();
  const role = viewer?.role ?? null;
  const relatedShows = getRelatedShows(show, 3);
  const paymentSchedule = paymentGateway.buildSchedule(show.priceFromEur);
  const showJsonLd = buildShowJsonLd(show);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Accueil", path: "/" },
    { name: "Nos spectacles", path: "/spectacles" },
    { name: show.title, path: `/spectacles/${show.slug}` },
  ]);

  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <div className="ambient-mesh relative pb-24">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(showJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mx-auto max-w-7xl px-5 pt-10 sm:px-8 lg:pt-14">
        {/* Fil d'Ariane */}
        <nav
          aria-label="Fil d'Ariane"
          className="mb-8 flex flex-wrap items-center gap-2 text-xs text-slate-400"
        >
          <Link
            href="/spectacles"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-slate-200 transition hover:border-violet-400/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Retour au catalogue</span>
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/spectacles?categorie=${show.category}`}
            className="transition hover:text-white"
          >
            {show.categoryLabel}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-white">{show.title}</span>
        </nav>

        {/* Grille principale */}
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Colonne gauche : Galerie & récit */}
          <div className="space-y-10 lg:col-span-8">
            <ShowGallery
              title={show.title}
              gallery={show.gallery}
              videoPreviewCaption={show.videoPreviewCaption}
              videoPreviewDuration={show.videoPreviewDuration}
            />

            {/* Expérience */}
            <section className="glass-panel rounded-3xl p-6 sm:p-8">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                <span>L&apos;expérience scénique</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-white">
                Le spectacle
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-300">
                {show.experienceDescription}
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {show.highlights.map((highlight) => (
                  <div
                    key={highlight}
                    className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <span className="text-sm leading-snug text-slate-200">
                      {highlight}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Fiche technique */}
            <section className="glass-panel rounded-3xl p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
                <Wrench className="h-3.5 w-3.5 text-violet-400" />
                <span>Fiche technique</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-white">
                Sur place
              </h2>

              <dl className="mt-6 divide-y divide-white/[0.07]">
                {show.technicalSpecs.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4"
                  >
                    <dt className="text-sm font-medium text-slate-400 sm:col-span-4">
                      {spec.label}
                    </dt>
                    <dd className="text-sm font-medium text-white sm:col-span-8">
                      {spec.value}
                    </dd>
                  </div>
                ))}
                <div className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="text-sm font-medium text-slate-400 sm:col-span-4">
                    Temps de montage
                  </dt>
                  <dd className="text-sm font-medium text-white sm:col-span-8">
                    {show.setupTime}
                  </dd>
                </div>
                <div className="grid gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="text-sm font-medium text-slate-400 sm:col-span-4">
                    Configuration
                  </dt>
                  <dd className="text-sm font-medium text-white sm:col-span-8">
                    {show.indoorOutdoor}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Disponibilités indicatives */}
            <section>
              <AvailabilityPreview
                showSlug={show.slug}
                allowBooking={role !== "provider"}
              />
            </section>
          </div>

          {/* Colonne droite : Panneau de réservation sticky */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4">
            <div className="glass-panel rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
                  {show.categoryLabel}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  {show.indoorOutdoor}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white">
                {show.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {show.subtitle}
              </p>

              {/* Prix & échéancier */}
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#070912] p-4">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Budget indicatif
                </p>
                <p className="mt-1 font-mono text-xl font-semibold whitespace-nowrap text-white">
                  {show.priceLabel}
                </p>
                {paymentSchedule.depositAmountEur !== null ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                    <CreditCard className="h-3.5 w-3.5 text-sky-400" />
                    <span>
                      Acompte indicatif 30 % :{" "}
                      <strong className="text-slate-200">
                        {paymentSchedule.depositAmountEur.toLocaleString("fr-FR")}{" "}
                        €
                      </strong>
                    </span>
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-400">
                    Chiffrage sur mesure selon nombre d&apos;appareils, lieu et
                    création dédiée.
                  </p>
                )}
              </div>

              {/* Infos clés */}
              <ul className="mt-6 space-y-3.5 text-sm">
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <div>
                    <p className="text-xs text-slate-400">Durée indicative</p>
                    <p className="font-medium text-white">
                      {show.durationLabel}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <div>
                    <p className="text-xs text-slate-400">
                      Nombre de spectateurs conseillé
                    </p>
                    <p className="font-medium text-white">
                      {show.audienceLabel}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <div>
                    <p className="text-xs text-slate-400">
                      Zone géographique d&apos;intervention
                    </p>
                    <p className="font-medium text-white">
                      {show.coverageZone}
                    </p>
                  </div>
                </li>
              </ul>

              {/* Types d'événements adaptés */}
              <div className="mt-6 border-t border-white/[0.08] pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Événements adaptés
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {show.eventTypeLabels.map((label) => (
                    <span
                      key={label}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-200"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              {/* CTA principal */}
              <div className="mt-7 space-y-3">
                {role === "provider" ? (
                  <Link
                    href="/proposer"
                    className="btn-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
                  >
                    <span>Proposer</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    href={`/reserver?spectacle=${show.slug}`}
                    className="btn-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
                  >
                    <span>Réserver</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )}
                {role === null ? (
                  <Link
                    href="/proposer"
                    className="btn-secondary flex w-full items-center justify-center rounded-full px-6 py-3 text-xs font-semibold text-slate-200"
                  >
                    Proposer un spectacle
                  </Link>
                ) : (
                  <Link
                    href="/contact"
                    className="btn-secondary flex w-full items-center justify-center rounded-full px-6 py-3 text-xs font-semibold text-slate-200"
                  >
                    Une question
                  </Link>
                )}
              </div>
            </div>

            {/* Bloc Studio partenaire */}
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Studio partenaire vérifié</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-white">
                  <Award className="h-3.5 w-3.5 text-violet-400" />
                  {show.provider.rating.toFixed(1)}/5
                </span>
              </div>
              <p className="mt-2 font-display text-base font-semibold text-white">
                {show.provider.name}
              </p>
              <p className="text-xs text-slate-400">
                Base opérationnelle : {show.provider.city}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {show.provider.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[0.68rem] text-slate-300"
                  >
                    {cert}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </div>

        {/* Spectacles similaires */}
        <section className="mt-24 border-t border-white/10 pt-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
                Continuer l&apos;exploration
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-white">
                Autres spectacles
              </h2>
            </div>
            <Link
              href="/spectacles"
              className="btn-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <span>Voir tout le catalogue</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {relatedShows.map((related) => (
              <ShowCard key={related.slug} show={related} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
