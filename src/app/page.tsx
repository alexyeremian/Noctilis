import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { SHOW_CATEGORIES } from "@/data/categories";
import { getFeaturedShows } from "@/data/shows";
import { ShowCard } from "@/components/shows/ShowCard";
import { getSession } from "@/lib/auth/session";

const OCCASIONS = [
  { href: "/spectacles?evenement=mariage-exception", label: "Mariage" },
  { href: "/reserver", label: "Anniversaire" },
  { href: "/reserver", label: "Fête" },
  { href: "/entreprises", label: "Entreprise" },
];

export default async function HomePage() {
  const viewer = await getSession();
  const role = viewer?.role ?? null;
  const showReserve = role !== "provider";
  const showPropose = role !== "consumer";
  const featuredShows = getFeaturedShows().slice(0, 3);

  return (
    <div>
      <section className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-12">
        <div className="relative flex min-h-[46vh] items-end lg:col-span-7 lg:min-h-0">
          <Image
            src="/images/hero-drones.jpg"
            alt="Essaim de drones lumineux au-dessus d'un domaine, la nuit"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05060a] via-[#05060a]/55 to-[#05060a]/20" />
          <div className="relative z-10 w-full px-5 pt-16 pb-10 sm:px-8 lg:px-12 lg:pb-16">
            <p className="text-sm font-medium text-sky-200">Place de marché</p>
            <h1 className="mt-3 max-w-xl font-display text-4xl font-semibold leading-[1.02] tracking-tight text-white sm:text-6xl">
              Le spectacle, simplement.
            </h1>
            <p className="mt-4 max-w-md text-base text-slate-200 sm:text-lg">
              {role === "provider"
                ? "Drones, lasers, mapping, immersif. Présentez le vôtre."
                : role === "consumer"
                  ? "Drones, lasers, mapping, immersif. Choisissez le vôtre."
                  : "Drones, lasers, mapping, immersif. Vous réservez, ou vous proposez."}
            </p>
          </div>
        </div>

        <div className="flex flex-col border-white/10 lg:col-span-5 lg:border-l">
          {showReserve ? (
            <div
              data-testid="door-reserver"
              className="flex flex-1 flex-col justify-between gap-8 px-5 py-8 sm:px-8 lg:px-10 lg:py-12"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                  Réserver
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white">
                  Je cherche un spectacle
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Particulier ou entreprise.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {OCCASIONS.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-sm text-slate-100 transition hover:border-violet-400/50"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/spectacles"
                  className="btn-primary inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                >
                  Voir les spectacles
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/mia"
                  className="btn-secondary inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                >
                  En parler avec Mia
                </Link>
              </div>
            </div>
          ) : null}

          {showPropose ? (
            <div
              data-testid="door-proposer"
              className={`flex flex-1 flex-col justify-between gap-8 bg-white/[0.02] px-5 py-8 sm:px-8 lg:px-10 lg:py-12 ${
                showReserve ? "border-t border-white/10" : ""
              }`}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
                  Proposer
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white">
                  Je propose un spectacle
                </h2>
                <p className="mt-2 max-w-sm text-sm text-slate-400">
                  Drones, lasers, mapping, robotique, pyrotechnie.
                </p>
              </div>
              <Link
                href="/proposer"
                className="btn-secondary inline-flex w-fit items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
              >
                Proposer
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-white">
            Univers
          </h2>
          <Link
            href="/spectacles"
            className="text-sm font-medium text-sky-300 hover:text-white"
          >
            Tout voir
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {SHOW_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              href={`/spectacles?categorie=${category.slug}`}
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10"
            >
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="(max-width: 768px) 50vw, 20vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#05060a] via-[#05060a]/20 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-3 font-display text-lg font-semibold text-white">
                {category.shortLabel}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-white">
            En ce moment
          </h2>
          <Link
            href="/spectacles"
            className="text-sm font-medium text-sky-300 hover:text-white"
          >
            Le catalogue
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {featuredShows.map((show) => (
            <ShowCard key={show.slug} show={show} />
          ))}
        </div>
      </section>
    </div>
  );
}
