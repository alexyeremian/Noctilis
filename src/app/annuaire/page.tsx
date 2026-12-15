import type { Metadata } from "next";
import Link from "next/link";
import { DirectoryClient } from "@/components/directory/DirectoryClient";
import { loadTechShowDirectory } from "@/lib/directory/tech-shows";

export const metadata: Metadata = {
  title: "Annuaire",
  description:
    "Entreprises qui vendent des spectacles de drones, et ateliers de mapping, telles que les annuaires ouverts les publient.",
};

export const revalidate = 21600;

export default async function AnnuairePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; metier?: string }>;
}) {
  const params = await searchParams;
  const directory = await loadTechShowDirectory();

  return (
    <div className="ambient-mesh relative pb-20">
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-6 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">Annuaire</h1>
        <p className="mt-3 max-w-2xl text-base text-slate-300">
          Les entreprises qui vendent un spectacle technologique, là où un annuaire ouvert les publie. Les shows de
          drones et le mapping vidéo y sont. Le laser de spectacle, l&apos;immersif et le reste du spectacle vivant
          n&apos;ont pas de registre mondial ouvert : ils n&apos;apparaissent pas, et Noctilis n&apos;en ajoute pas.
        </p>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Ce n&apos;est pas le catalogue Noctilis, et ce n&apos;est pas une liste exhaustive. Les sociétés françaises dont le
          code NAF est 82.30Z sont à part, dans les{" "}
          <Link href="/annuaire/organisateurs" className="text-sky-300">
            organisateurs de foires et salons
          </Link>
          .
        </p>
      </section>
      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <DirectoryClient
          entries={directory.entries}
          notes={directory.notes}
          initialQuery={params.q ?? ""}
          initialTrade={params.metier ?? "Tous"}
        />
      </section>
    </div>
  );
}
