import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FaqAccordion, type FaqItem } from "@/components/faq/FaqAccordion";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Comment ça marche",
  description:
    "Quatre étapes : choisir un spectacle, envoyer la date et le lieu, recevoir une réponse sous 24 h, puis le jour J.",
};

const STEPS = [
  {
    n: "1",
    title: "Choisissez",
    text: "Un spectacle du catalogue, ou une recommandation.",
  },
  {
    n: "2",
    title: "Envoyez",
    text: "Date, lieu, nombre de personnes, budget.",
  },
  {
    n: "3",
    title: "On répond",
    text: "Sous 24 h : faisabilité et prix.",
  },
  {
    n: "4",
    title: "Le jour J",
    text: "L'équipe installe, joue, range.",
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Combien de temps à l'avance faut-il réserver un spectacle de drones ?",
    answer:
      "En extérieur, comptez 4 à 6 semaines pour les autorisations DGAC. En intérieur, pour un laser ou des micro-drones, 10 à 15 jours suffisent souvent.",
  },
  {
    question: "Que se passe-t-il en cas de météo défavorable ?",
    answer:
      "Les drones volent jusqu'à 35 km/h de vent. Orage ou rafales fortes : on prévoit une fenêtre plus tard dans la soirée, ou un report écrit dans le contrat.",
  },
  {
    question: "Peut-on intégrer un logo, un prénom ou une musique ?",
    answer:
      "Oui. Logo, prénom, couleurs et musique se valident sur une simulation avant le jour J.",
  },
  {
    question: "Comment se règle la date ?",
    answer:
      "La demande est gratuite. Après accord, un acompte de 30 % bloque l'équipe. Le solde est dû 15 jours avant.",
  },
  {
    question: "Vous sortez de Paris ?",
    answer:
      "Oui : France, Suisse, Belgique, Monaco, et le reste de l'Europe. Le déplacement est une ligne du devis.",
  },
];

export default async function CommentCaMarchePage() {
  const viewer = await getSession();
  const provider = viewer?.role === "provider";
  return (
    <div className="ambient-mesh pb-20">
      <section className="mx-auto max-w-3xl px-5 pt-10 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Comment ça marche
        </h1>
        <ol className="mt-8 divide-y divide-white/10 border-y border-white/10">
          {STEPS.map((step) => (
            <li key={step.n} className="flex gap-5 py-5">
              <span className="font-mono text-sm text-sky-300">{step.n}</span>
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  {step.title}
                </h2>
                <p className="mt-1 text-sm text-slate-400">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-3xl px-5 pt-14 sm:px-8">
        <h2 className="font-display text-2xl font-semibold text-white">
          Questions
        </h2>
        <div className="mt-6">
          <FaqAccordion items={FAQ_ITEMS} />
        </div>
        <Link
          href={provider ? "/proposer" : "/reserver"}
          className="btn-primary mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
        >
          {provider ? "Proposer" : "Réserver"}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
