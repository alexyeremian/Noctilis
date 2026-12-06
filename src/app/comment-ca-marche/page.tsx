import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  Compass,
  CreditCard,
  FileCheck2,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { FaqAccordion, type FaqItem } from "@/components/faq/FaqAccordion";

export const metadata: Metadata = {
  title: "Comment ça marche ? — Processus, Sécurité & Réservation",
  description:
    "Découvrez les 4 étapes pour concevoir et réserver votre spectacle sur NOCTILIS : sélection, étude de faisabilité, autorisations DGAC & LSO, et production clé en main.",
};

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Curation & comparaison transparente",
    description:
      "Explorez nos 12 productions originales classées par univers, enveloppe budgétaire et typologie d'événement. Chaque fiche expose les prérequis techniques, la durée, la capacité spectateurs et les prochains créneaux disponibles.",
    deliverable: "Accès libre aux fiches techniques & créneaux indicatifs",
    icon: Compass,
  },
  {
    step: "02",
    title: "Étude de faisabilité & option 72h",
    description:
      "Dès réception de votre brief, un producteur dédié analyse le site pressenti (vue satellite, hauteur sous plafond, zones aériennes, puissance électrique) et bloque une option prioritaire auprès du studio partenaire.",
    deliverable: "Proposition chiffrée & note de faisabilité sous 24h ouvrées",
    icon: CalendarCheck,
  },
  {
    step: "03",
    title: "Direction artistique & autorisations",
    description:
      "Après validation du devis et règlement de l'acompte sécurisé de 30 %, nos directeurs artistiques conçoivent votre storyboard 3D pendant que notre pôle réglementaire gère les autorisations DGAC, préfecture ou sécurité laser.",
    deliverable: "Prévisualisation 3D validée + dossier réglementaire complet",
    icon: FileCheck2,
  },
  {
    step: "04",
    title: "Répétition & représentation le jour J",
    description:
      "Nos équipes techniques installent le dispositif en toute discrétion, effectuent les tests télémétriques et déclenchent le spectacle au timecode exact. Vous profitez pleinement de l'instant avec vos invités.",
    deliverable: "Régie complète, sécurité active & assistance jusqu'au démontage",
    icon: Wand2,
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Combien de temps à l'avance faut-il réserver un spectacle de drones ?",
    answer:
      "Pour un spectacle de drones en extérieur, un délai de 4 à 6 semaines est recommandé afin d'obtenir sereinement les autorisations aéronautiques DGAC et préfectorales. Pour nos micro-drones en intérieur (Essaim de Chambre), nos shows laser ou nos performances LED, un délai de 10 à 15 jours suffit généralement.",
  },
  {
    question: "Que se passe-t-il en cas de météo défavorable pour un spectacle extérieur ?",
    answer:
      "Nos équipes suivent des relevés météorologiques aéronautiques précis jusqu'au jour J. Les drones volent jusqu'à 35 km/h de vent et sous brume légère. Si un orage ou des rafales sévères imposent un report, nous prévoyons systématiquement des fenêtres de tir alternatives dans la soirée ou une clause de report claire dans votre contrat.",
  },
  {
    question: "Peut-on intégrer notre logo, un prénom ou une musique sur mesure ?",
    answer:
      "Oui. Tous nos spectacles de drones, de mapping vidéo, d'hologrammes et de robotique scénique permettent d'intégrer vos emblèmes, messages clés, couleurs de marque et bande-son personnalisée. Vous validez une simulation 3D réaliste avant le jour de l'événement.",
  },
  {
    question: "Comment fonctionne le règlement et la sécurisation de la date ?",
    answer:
      "La demande de devis est gratuite et sans engagement. Une fois le devis technique validé, un acompte de 30 % (par virement professionnel ou lien sécurisé Stripe) verrouille définitivement l'équipe artistique et lance la phase de création. Le solde est réglé 15 jours avant la représentation.",
  },
  {
    question: "Intervenez-vous en dehors de Paris et à l'international ?",
    answer:
      "Nos studios partenaires sont implantés à Paris, Lyon, Bordeaux, Marseille, Nice et Genève, et interviennent partout en France, en Suisse, en Belgique, à Monaco et dans toute l'Europe. Les frais de déplacement technique sont toujours détaillés de manière transparente sur le devis.",
  },
];

export default function CommentCaMarchePage() {
  return (
    <div className="ambient-mesh relative pb-24">
      {/* En-tête */}
      <section className="mx-auto max-w-7xl px-5 pt-14 pb-12 sm:px-8 lg:pt-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>Parcours client transparent</span>
          </div>
          <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Comment fonctionne{" "}
            <span className="text-gradient-luminous">NOCTILIS ?</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Nous transformons la complexité technique et réglementaire des
            spectacles innovants en une expérience simple, sécurisée et
            parfaitement orchestrée.
          </p>
        </div>
      </section>

      {/* 4 étapes détaillées */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          {PROCESS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                className="glass-panel flex flex-col rounded-3xl p-7 sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/12 text-violet-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-3xl font-semibold text-white/15">
                    {item.step}
                  </span>
                </div>

                <h2 className="mt-6 font-display text-2xl font-semibold text-white">
                  {item.title}
                </h2>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>

                <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#070912] px-4 py-3 text-xs text-sky-300">
                  Livrable : <span className="text-slate-200">{item.deliverable}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Sécurité & transparence financière */}
      <section className="border-y border-white/[0.08] bg-[#070911] py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-2">
          <div className="glass-panel rounded-3xl p-7 sm:p-8">
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
              <ShieldCheck className="h-4 w-4 text-violet-400" />
              <span>Cadre sécurité & conformité</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-white">
              Autorisations & assurances gérées de bout en bout
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Chaque spectacle fait l&apos;objet d&apos;un protocole certifié :
              déclarations aériennes SORA/DGAC pour les vols de drones de nuit,
              supervision par un Laser Safety Officer (norme IEC 60825-1) pour
              les lasers haute puissance et qualification F4-T2 pour les effets
              pyrotechniques.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-7 sm:p-8">
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
              <CreditCard className="h-4 w-4 text-sky-400" />
              <span>Échéancier clair & sécurisé</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-white">
              Un budget maîtrisé sans frais cachés
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Nos devis détaillent chaque poste : direction artistique, matériel,
              équipes sur site, démarches administratives et logistique. Le
              verrouillage s&apos;effectue par acompte de 30 % à la signature,
              avec paiement en ligne sécurisé ou virement institutionnel.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ interactive */}
      <section className="mx-auto max-w-4xl px-5 pt-20 sm:px-8">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">
            Questions fréquentes
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold text-white sm:text-4xl">
            Tout savoir avant de réserver
          </h2>
        </div>

        <FaqAccordion items={FAQ_ITEMS} />

        <div className="mt-12 text-center">
          <Link
            href="/reserver"
            className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-semibold"
          >
            <span>Démarrer ma demande de devis</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
