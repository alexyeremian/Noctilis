import { getShowBySlug } from "@/data/shows";
import { commissionEur, commissionRate } from "@/lib/mia/commission";
import type { MiaBrief, QuoteModel } from "@/lib/mia/types";
import type { Show } from "@/lib/types";

export function buildEstimate(brief: MiaBrief, show: Show): QuoteModel {
  const rate = commissionRate();
  const ht = show.priceFromEur;
  const lines = [
    {
      label: show.title,
      amountEur: ht,
      note:
        ht === null
          ? "Le catalogue ne publie pas de prix d'appel. Montant à confirmer."
          : `Prix d'appel catalogue (${show.priceLabel}). Estimation, pas un devis ferme.`,
    },
    {
      label: "Durée indiquée",
      amountEur: null,
      note: show.durationLabel,
    },
    {
      label: "Caractéristiques catalogue",
      amountEur: null,
      note: show.technicalSpecs.map((spec) => `${spec.label} : ${spec.value}`).join(" · "),
    },
  ];
  for (const option of brief.options) {
    lines.push({
      label: option,
      amountEur: null,
      note: "Non chiffré : aucun tarif prestataire n'est publié pour cette ligne.",
    });
  }
  if (brief.budgetEur !== null && ht !== null && brief.budgetEur < ht) {
    lines.push({
      label: "Écart au budget",
      amountEur: null,
      note: `Le budget indiqué (${brief.budgetEur.toLocaleString("fr-FR")} €) est sous le prix d'appel.`,
    });
  }
  return {
    id: "pending",
    kind: "estimation",
    title: `Estimation — ${show.title}`,
    providerName: show.provider.name,
    providerId: show.provider.id,
    showSlug: show.slug,
    lines,
    htEur: ht,
    vatNote: "Taux de TVA non confirmé pour cette prestation.",
    ttcNote: "TTC non calculé tant que le taux n'est pas connu.",
    commissionRate: rate,
    commissionEur: commissionEur(ht, rate),
    commissionNote:
      "Commission plateforme indicative sur le montant HT estimé. Elle n'est pas ajoutée au prix client.",
    status: "estimation",
    disclaimer:
      "Document d'estimation. Il ne devient un devis qu'après validation du prestataire, via la plateforme.",
  };
}

export function estimateForBrief(brief: MiaBrief): QuoteModel | null {
  const show = brief.selectedShowSlug ? getShowBySlug(brief.selectedShowSlug) : null;
  if (!show) return null;
  return buildEstimate(brief, show);
}
