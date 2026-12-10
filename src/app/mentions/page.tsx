import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mentions",
  description:
    "Éditeur, contact et usage de l'adresse e-mail pour le compte NOCTILIS.",
};

export default function MentionsPage() {
  return (
    <article className="mx-auto max-w-xl px-5 py-16 sm:px-8 sm:py-20">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">
        Légal
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-white">
        Mentions
      </h1>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-white">Éditeur</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          NOCTILIS
          <br />
          14 Rue de Turenne, Paris
          <br />
          <a href="mailto:contact@noctilis.fr" className="text-white hover:text-sky-200">
            contact@noctilis.fr
          </a>
          <br />
          <a href="tel:+33186954210" className="text-white hover:text-sky-200">
            +33 1 86 95 42 10
          </a>
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Place de marché de spectacles. Le catalogue s&apos;ouvre avec un compte.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold text-white">Données</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          L&apos;adresse e-mail sert à ouvrir la session. Elle n&apos;est pas vendue.
          Pour la consulter ou la retirer, écrivez à{" "}
          <a href="mailto:contact@noctilis.fr" className="text-white hover:text-sky-200">
            contact@noctilis.fr
          </a>
          .
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold text-white">Hébergement</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Le site est publié à l&apos;adresse https://noctilis.apps.grok.bot.
        </p>
      </section>

      <Link
        href="/connexion"
        className="mt-12 inline-flex text-sm font-medium text-sky-300 hover:text-white"
      >
        Retour à l&apos;entrée
      </Link>
    </article>
  );
}
