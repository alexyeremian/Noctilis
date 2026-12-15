import type { Metadata } from "next";
import Link from "next/link";
import { SyncButton } from "@/components/inpi/SyncButton";
import { counts, listEventCompanies } from "@/lib/inpi/sync";

export const metadata: Metadata = {
  title: "Organisateurs 82.30Z",
  description:
    "Sociétés actives dont le code NAF est 82.30Z, repérées dans l'annuaire public puis lues au registre INPI.",
};

export const dynamic = "force-dynamic";

export default async function OrganisateursPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const [progress, list] = await Promise.all([counts(), listEventCompanies(query)]);

  return (
    <div className="ambient-mesh relative pb-20">
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-6 sm:px-8 sm:pt-14">
        <p className="text-sm text-slate-400">
          <Link href="/annuaire" className="text-sky-300">
            Annuaire
          </Link>
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Organisateurs de foires et salons
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-300">
          Sociétés en activité dont le code NAF est 82.30Z. Le repérage vient de l&apos;annuaire public des entreprises.
          Le compte INPI complète chaque fiche avec le domaine déclaré au registre et le texte d&apos;activité.
        </p>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Le registre ne publie ni catalogue de prestations ni tarifs. Aucun prix n&apos;est ajouté. Les dirigeants ne sont
          pas enregistrés. Une société non diffusible n&apos;est pas conservée.
        </p>
        <p className="mt-3 text-sm text-slate-300">
          {progress.discovered.toLocaleString("fr-FR")} sociétés en base, dont {progress.stored.toLocaleString("fr-FR")} lues
          au registre INPI. {progress.pending.toLocaleString("fr-FR")} attendent encore cette lecture.
          {progress.discoveryDone ? " Le repérage des départements est terminé." : " Le repérage continue département par département."}
        </p>
        <SyncButton label={progress.discoveryDone ? "Lire le lot suivant au registre" : "Récupérer le lot suivant"} />
      </section>
      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <form className="mb-6" action="/annuaire/organisateurs">
          <input
            name="q"
            defaultValue={query}
            placeholder="Nom de la société"
            className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white"
          />
        </form>
        {list.companies.length === 0 ? (
          <p className="text-sm text-slate-400">Aucune société enregistrée pour cette recherche.</p>
        ) : (
          <ul className="grid gap-3">
            {list.companies.map((company) => (
              <li key={company.siren} className="rounded-3xl border border-white/10 p-4">
                <h2 className="font-display text-lg text-white">{company.name}</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {company.siren}
                  {company.postalCode || company.city ? ` · ${[company.postalCode, company.city].filter(Boolean).join(" ")}` : ""}
                  {" · NAF 82.30Z"}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  {company.website ? (
                    <a href={company.website} target="_blank" rel="noreferrer" className="text-sky-300">
                      {company.website.replace(/^https:\/\//, "")}
                    </a>
                  ) : (
                    "Domaine non publié au registre."
                  )}
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  {company.activityText ?? "Texte d'activité pas encore lu au registre. Pas de tarif."}
                </p>
              </li>
            ))}
          </ul>
        )}
        {list.total > list.companies.length ? (
          <p className="mt-4 text-sm text-slate-500">
            {list.companies.length} affichées sur {list.total.toLocaleString("fr-FR")}.
          </p>
        ) : null}
      </section>
    </div>
  );
}
