import React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="ambient-mesh flex min-h-[70vh] items-center justify-center px-5 py-20">
      <div className="glass-panel max-w-lg rounded-3xl p-8 text-center sm:p-12">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
          <Sparkles className="h-5 w-5" />
        </span>
        <p className="mt-5 font-mono text-xs uppercase tracking-[0.25em] text-sky-300">
          Erreur 404
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-white">
          Cette scène n&apos;existe pas encore.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          La page demandée a été déplacée ou l&apos;adresse est incomplète.
          Retournez à l&apos;accueil ou explorez nos spectacles disponibles.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Retour à l&apos;accueil</span>
          </Link>
          <Link
            href="/spectacles"
            className="btn-secondary rounded-full px-6 py-3 text-sm font-semibold"
          >
            Voir les spectacles
          </Link>
        </div>
      </div>
    </div>
  );
}
